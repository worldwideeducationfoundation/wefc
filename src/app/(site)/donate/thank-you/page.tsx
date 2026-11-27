import type { Metadata } from "next";
import Link from "next/link";
import { cad } from "@/lib/giving";
import { getSiteSettings } from "@/server/settings";
import { stripe } from "@/server/stripe";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

/** Where Stripe sends a donor after paying: /donate/thank-you?session_id=cs_… */
export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const [{ session_id: id = "" }, settings] = await Promise.all([searchParams, getSiteSettings()]);

  // Read the gift back from Stripe, so nothing in the address can change what is shown.
  let gift: { name: string; amount: number; monthly: boolean; email: string } | null = null;
  const s = stripe();
  if (s && /^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) {
    try {
      const session = await s.checkout.sessions.retrieve(id);
      if (session.status === "complete") {
        gift = {
          name: session.metadata?.first_name ?? "",
          amount: (session.amount_total ?? 0) / 100,
          monthly: session.mode === "subscription",
          email: session.customer_details?.email ?? session.customer_email ?? "",
        };
      }
    } catch {
      // Unknown session: the general thank-you below still applies.
    }
  }

  return (
    <div className="pg-give">
      <section className="gv-hero gv-hero-short" aria-labelledby="gv-title">
        <div className="gv-cx">
          <p className="gv-eyebrow">Thank you</p>
          <h1 id="gv-title">Thank you{gift?.name ? `, ${gift.name}` : ""}!</h1>
          <p className="gv-lede">Your gift gives children in Chitral a bright beginning.</p>
        </div>
      </section>
      <div className="gv-cx">
        <div className="gv-result">
          <h2>Your gift was received</h2>
          <p>
            {gift
              ? gift.monthly
                ? `Your monthly gift of ${cad(gift.amount)} is set up. Thank you for giving every month.`
                : `We received your gift of ${cad(gift.amount)}.`
              : "Your payment went through."}
          </p>
          <p>
            An official donation receipt for income tax purposes will be emailed to you{gift?.email ? ` at ${gift.email}` : ""}. If it hasn’t
            arrived within a few days, please check your spam folder or write to <a href={`mailto:${settings.email}`}>{settings.email}</a>.
          </p>
          <p className="gv-hint">
            {settings.name} is a registered Canadian charity, #{settings.charityNumber} RR 0001.
          </p>
          <Link className="gv-pay gv-pay-inline" href="/">
            Back to the home page
          </Link>
        </div>
      </div>
    </div>
  );
}
