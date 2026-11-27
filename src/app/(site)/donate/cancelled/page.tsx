import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Gift not completed", robots: { index: false } };

/** Where Stripe sends a donor who leaves its payment page without paying. */
export default function CancelledPage() {
  return (
    <div className="pg-give">
      <section className="gv-hero gv-hero-short" aria-labelledby="gv-title">
        <div className="gv-cx">
          <p className="gv-eyebrow">No payment was made</p>
          <h1 id="gv-title">Your gift wasn’t completed</h1>
          <p className="gv-lede">You left the secure payment page, so nothing was charged.</p>
        </div>
      </section>
      <div className="gv-cx">
        <div className="gv-result">
          <h2>Would you like to try again?</h2>
          <p>Your gift still makes a difference. When you complete it, we will email you an official donation receipt for income tax purposes.</p>
          <p>
            You can also give by Interac e-Transfer to <a href="mailto:wefcanada1@gmail.com">wefcanada1@gmail.com</a>. Please include your full
            name and mailing address in the message so we can issue your receipt.
          </p>
          <Link className="gv-pay gv-pay-inline" href="/donate#give">
            Return to the donation form
          </Link>
        </div>
      </div>
    </div>
  );
}
