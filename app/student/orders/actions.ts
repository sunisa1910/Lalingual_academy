"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { stripe, stripeReady } from "@/lib/stripe";
import { createAdmin } from "@/lib/supabase/admin";

/** Reserve the chosen times and go to payment. Returns a message only when it fails. */
export async function startOrder(courseId: string, slots: string[]): Promise<string> {
  const { supabase, profile } = await requireProfile("student");
  const { data: old } = await supabase.from("orders").select("stripe_session_id")
    .match({ course_id: courseId, student_id: profile.id, status: "awaiting" }).not("stripe_session_id", "is", null);
  const { data, error } = await supabase.rpc("start_order", { p_course: courseId, p_slots: slots });
  if (error) return error.message;
  await expire(old?.map((o) => o.stripe_session_id as string) ?? []);
  redirect(`/student/orders/${data}`);
}

export async function payWithStripe(orderId: string) {
  const { supabase, profile } = await requireProfile("student");
  if (!stripeReady()) throw new Error("Stripe is not set up");
  const { data: o } = await supabase.from("orders").select("id, amount_thb, status, course_id, stripe_session_id, courses(title)")
    .match({ id: orderId, student_id: profile.id }).single();
  if (!o || o.status !== "awaiting") redirect(`/student/orders/${orderId}`);

  if (o.stripe_session_id) {
    const s = await stripe().checkout.sessions.retrieve(o.stripe_session_id);
    if (s.status === "open" && s.url) redirect(s.url);
    if (s.status === "complete") redirect(`/student/orders/${orderId}?paid=1`);
  }
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}/student/orders/${orderId}`;
  const expires = Math.floor(Date.now() / 1000) + 31 * 60; // Stripe's minimum is 30 minutes
  const session = await stripe().checkout.sessions.create({
    mode: "payment", locale: "th", customer_email: profile.email, client_reference_id: orderId,
    line_items: [{ quantity: 1, price_data: {
      currency: "thb", unit_amount: o.amount_thb * 100,
      product_data: { name: (o.courses as unknown as { title: string }).title },
    } }],
    metadata: { order_id: orderId }, payment_intent_data: { metadata: { order_id: orderId } },
    success_url: `${base}?paid=1`, cancel_url: base, expires_at: expires,
  });
  const { data: ok, error } = await createAdmin().rpc("attach_stripe_session", {
    p_order: orderId, p_session: session.id, p_until: new Date((expires + 180) * 1000).toISOString(),
  });
  if (error || !ok) { await expire([session.id]); redirect(`/student/orders/${orderId}`); }
  redirect(session.url!);
}

export async function cancelOrder(orderId: string, courseId: string) {
  const { supabase, profile } = await requireProfile("student");
  const { data: o } = await supabase.from("orders").select("stripe_session_id").match({ id: orderId, student_id: profile.id }).single();
  const { error } = await supabase.rpc("cancel_order", { p_order: orderId });
  if (error) throw new Error(error.message);
  if (o?.stripe_session_id) await expire([o.stripe_session_id]);
  revalidatePath("/student", "layout");
  redirect(`/student/checkout/${courseId}`);
}

/** Close old payment pages so nobody pays for a cancelled order. */
async function expire(ids: string[]) {
  if (!stripeReady()) return;
  await Promise.all(ids.map((id) => stripe().checkout.sessions.expire(id).catch(() => null)));
}
