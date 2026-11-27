import { absoluteUrl } from "@/lib/site-url";
import { EMAIL, type GiftSelection, PARTS, POSTAL_CODE, PROVINCES, formatPostalCode, priceGift } from "@/lib/giving";
import { stripe } from "@/server/stripe";

/**
 * POST /api/donate/checkout — the donation form's hand-off to Stripe.
 *
 * Body: { selection: GiftSelection, donor: DonorInput }.
 * Re-prices the gift from src/lib/giving.ts (the browser's total is never
 * used), checks the donor's details, creates a Stripe Checkout Session in CAD
 * and answers { url } for the browser to go to. One-time gifts are a
 * "payment"; monthly gifts a "subscription" with a monthly price made on the fly.
 *
 * Everything a tax receipt needs (name, address, dedication, anonymity,
 * what was chosen) rides along as session metadata, so the webhook and the
 * Stripe Dashboard both have it.
 */
export async function POST(request: Request) {
  const s = stripe();
  if (!s) return Response.json({ error: "Online giving is not set up yet. Please try again later, or give by e-Transfer." }, { status: 503 });

  let body: { selection?: Partial<GiftSelection>; donor?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  const selection = body.selection ?? {};
  const gift = priceGift(selection);
  const { donor, errors: donorErrors } = checkDonor(body.donor ?? {});
  const errors = [...gift.errors, ...donorErrors];
  if (errors.length) return Response.json({ error: errors.join(" "), errors }, { status: 400 });

  const monthly = gift.frequency === "monthly";
  const centers = selection.option === "any" ? "" : String(Math.trunc(Number(selection.centers)));
  const parts =
    selection.option === "parts" ? PARTS.filter((p) => (selection.parts ?? []).includes(p.id)).map((p) => p.id).join(",") : "";

  // Stripe metadata: at most 50 keys and 500 characters a value.
  const metadata: Record<string, string> = {
    ...donor,
    gift_option: String(selection.option),
    gift_frequency: gift.frequency,
    gift_total_cad: gift.total.toFixed(2),
    centers,
    parts,
    gift_items: gift.items.map((i) => `${i.label}: $${i.amount}`).join("; ").slice(0, 500),
  };

  try {
    const session = await s.checkout.sessions.create({
      mode: monthly ? "subscription" : "payment",
      line_items: gift.items.map((item) => ({
        quantity: 1,
        price_data: {
          currency: "cad",
          unit_amount: Math.round(item.amount * 100),
          product_data: { name: `${item.label} (Bright Beginnings)` },
          ...(monthly ? { recurring: { interval: "month" as const } } : {}),
        },
      })),
      customer_email: donor.email,
      metadata,
      ...(monthly
        ? { subscription_data: { metadata, description: "Monthly gift to Worldwide Education Fund Canada" } }
        : {
            submit_type: "donate" as const,
            customer_creation: "always" as const,
            payment_intent_data: { metadata, description: "Gift to Worldwide Education Fund Canada" },
          }),
      success_url: `${absoluteUrl("/donate/thank-you")}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: absoluteUrl("/donate/cancelled"),
    });
    if (!session.url) throw new Error("Stripe returned no URL");
    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[donate] Stripe could not create a session:", err instanceof Error ? err.message : err);
    return Response.json({ error: "We could not reach the payment service. Please try again in a moment." }, { status: 502 });
  }
}

/** Trimmed text, cut to fit Stripe's 500-character metadata values. */
const text = (v: unknown, max = 500) => String(v ?? "").trim().slice(0, max);

function checkDonor(d: Record<string, unknown>) {
  const dedicationType = d.dedicationType === "honour" || d.dedicationType === "memory" ? d.dedicationType : "";
  const donor = {
    first_name: text(d.firstName, 100),
    last_name: text(d.lastName, 100),
    email: text(d.email, 200),
    phone: text(d.phone, 40),
    street: text(d.street, 200),
    city: text(d.city, 100),
    province: text(d.province, 2).toUpperCase(),
    postal_code: formatPostalCode(text(d.postalCode, 7)),
    anonymous: d.anonymous === true ? "yes" : "no",
    dedication_type: dedicationType,
    dedication_name: dedicationType ? text(d.dedicationName, 200) : "",
    message: text(d.message, 500),
  };

  const errors: string[] = [];
  if (!donor.first_name) errors.push("First name is required.");
  if (!donor.last_name) errors.push("Last name is required.");
  if (!EMAIL.test(donor.email)) errors.push("A valid email is required.");
  if (!donor.street) errors.push("Street address is required.");
  if (!donor.city) errors.push("City is required.");
  if (!PROVINCES.some(([code]) => code === donor.province)) errors.push("Choose a province or territory.");
  if (!POSTAL_CODE.test(donor.postal_code)) errors.push("Enter a postal code like A1A 1A1.");
  if (donor.dedication_type && !donor.dedication_name) errors.push("Enter the name for the dedication.");
  return { donor, errors };
}
