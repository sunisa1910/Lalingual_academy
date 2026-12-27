import "server-only";
import Stripe from "stripe";
import { adminReady, createAdmin } from "@/lib/supabase/admin";

export const stripeStatus = () => ({
  STRIPE_SECRET_KEY: !!process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: !!process.env.STRIPE_WEBHOOK_SECRET,
  SUPABASE_SECRET_KEY: adminReady(),
});
/** Card / PromptPay checkout switches on by itself once all three keys are set. */
export const stripeReady = () => Object.values(stripeStatus()).every(Boolean);

let client: Stripe | null = null;
export const stripe = () => (client ??= new Stripe(process.env.STRIPE_SECRET_KEY!));

/** Confirms the order behind a paid Checkout Session. Returns false while it is still unpaid. */
export async function settleSession(session: Stripe.Checkout.Session) {
  const order = session.metadata?.order_id;
  if (!order || session.payment_status !== "paid" || session.currency !== "thb") return false;
  const { error } = await createAdmin().rpc("settle_stripe_order", {
    p_order: order, p_session: session.id, p_amount: Math.round((session.amount_total ?? 0) / 100),
  });
  if (error) throw new Error(error.message);
  return true;
}
