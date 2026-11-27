import "server-only";
import Stripe from "stripe";

/**
 * Stripe, for the donation page. Keys come only from the environment
 * (Hostinger's environment-variable panel, or .env.local when developing):
 *
 *   STRIPE_SECRET_KEY       sk_test_… / sk_live_…   creates Checkout Sessions
 *   STRIPE_WEBHOOK_SECRET   whsec_…                 checks /api/donate/webhook calls really come from Stripe
 *   STRIPE_PUBLISHABLE_KEY  pk_…                    not needed by hosted Checkout; kept for later Stripe.js use
 *
 * The secret key never reaches the browser: this module is server-only.
 */
let client: Stripe | null = null;

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

export const stripeWebhookSecret = () => process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
