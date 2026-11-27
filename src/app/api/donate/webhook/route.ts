import type Stripe from "stripe";
import { execute } from "@/server/db";
import { stripe, stripeWebhookSecret } from "@/server/stripe";

/**
 * POST /api/donate/webhook — Stripe's confirmation that money arrived.
 *
 * Register this address in Stripe Dashboard → Developers → Webhooks for
 *   checkout.session.completed   the first payment of every gift
 *   invoice.paid                 each later month of a monthly gift
 * and put the endpoint's signing secret in STRIPE_WEBHOOK_SECRET.
 *
 * Each payment becomes a row in `donations` with the donor's name, address
 * and choices: the record official tax receipts are issued from.
 */
export async function POST(request: Request) {
  const s = stripe();
  const secret = stripeWebhookSecret();
  if (!s || !secret) return new Response("Webhook not configured", { status: 503 });

  // Stripe signs the exact bytes it sent, so read the body raw.
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(raw, request.headers.get("stripe-signature") ?? "", secret);
  } catch (err) {
    console.warn("[donate] Webhook signature check failed:", err instanceof Error ? err.message : err);
    return new Response("Bad signature", { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.payment_status !== "unpaid") {
        await record({
          stripeId: session.id,
          kind: "gift",
          frequency: session.mode === "subscription" ? "monthly" : "once",
          amount: (session.amount_total ?? 0) / 100,
          currency: session.currency ?? "cad",
          livemode: event.livemode,
          email: session.customer_details?.email ?? session.customer_email ?? null,
          meta: session.metadata ?? {},
          subscriptionId: typeof session.subscription === "string" ? session.subscription : (session.subscription?.id ?? null),
          paidAt: session.created,
        });
      }
    } else if (event.type === "invoice.paid") {
      const invoice = event.data.object;
      // The first month is already recorded from checkout.session.completed.
      if (invoice.billing_reason === "subscription_cycle") {
        const sub = invoice.parent?.subscription_details;
        await record({
          stripeId: invoice.id ?? `${event.id}`,
          kind: "monthly_renewal",
          frequency: "monthly",
          amount: invoice.amount_paid / 100,
          currency: invoice.currency,
          livemode: event.livemode,
          email: invoice.customer_email,
          meta: sub?.metadata ?? {},
          subscriptionId: typeof sub?.subscription === "string" ? sub.subscription : (sub?.subscription?.id ?? null),
          paidAt: invoice.status_transitions?.paid_at ?? invoice.created,
        });
      }
    }
  } catch (err) {
    // A 500 makes Stripe retry later, so nothing is lost while the database is down.
    console.error("[donate] Could not record", event.type, event.id, err);
    return new Response("Could not record", { status: 500 });
  }

  return Response.json({ received: true });
}

async function record(d: {
  stripeId: string;
  kind: "gift" | "monthly_renewal";
  frequency: "once" | "monthly";
  amount: number;
  currency: string;
  livemode: boolean;
  email: string | null;
  meta: Record<string, string>;
  subscriptionId: string | null;
  paidAt: number;
}) {
  const m = d.meta;
  const v = (k: string) => (m[k] ? m[k] : null);
  await execute(
    `INSERT IGNORE INTO donations
       (stripe_id, kind, frequency, amount, currency, livemode, email, first_name, last_name, phone, street, city,
        province, postal_code, anonymous, dedication_type, dedication_name, message, gift_option, gift_items,
        subscription_id, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      d.stripeId,
      d.kind,
      d.frequency,
      d.amount,
      d.currency.toUpperCase(),
      d.livemode ? 1 : 0,
      d.email ?? v("email"),
      v("first_name"),
      v("last_name"),
      v("phone"),
      v("street"),
      v("city"),
      v("province"),
      v("postal_code"),
      m.anonymous === "yes" ? 1 : 0,
      v("dedication_type"),
      v("dedication_name"),
      v("message"),
      v("gift_option"),
      v("gift_items"),
      d.subscriptionId,
      new Date(d.paidAt * 1000),
    ],
  );
  console.log(`[donate] Recorded ${d.kind} of ${d.amount} ${d.currency.toUpperCase()} (${d.stripeId})`);
}
