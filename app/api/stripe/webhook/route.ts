import { after } from "next/server";
import type Stripe from "stripe";
import { settleSession, stripe, stripeReady } from "@/lib/stripe";
import { syncGoogle } from "@/lib/google-calendar";

/** Stripe calls this when a payment succeeds; the order and its class times are confirmed here. */
export async function POST(req: Request) {
  if (!stripeReady()) return new Response("Stripe is not set up", { status: 503 });
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch { return new Response("Bad signature", { status: 400 }); }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    // A failure returns 500, so Stripe retries later.
    if (await settleSession(event.data.object)) after(syncGoogle);
  }
  return Response.json({ received: true });
}
