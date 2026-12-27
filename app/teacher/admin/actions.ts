"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

async function manager() {
  const { supabase, profile } = await requireProfile("teacher");
  if (profile.role !== "manager") redirect("/teacher");
  return supabase;
}
const hours = (f: FormData, k: string) => Math.min(168, Math.max(0, Math.round(Number(f.get(k))) || 0));

export async function saveSystem(f: FormData) {
  const supabase = await manager();
  const { error } = await supabase.from("app_settings").update({
    selling_open: f.get("selling_open") === "on", book_ahead_hours: hours(f, "book_ahead_hours"),
    cancel_hours: hours(f, "cancel_hours"), updated_at: new Date().toISOString(),
  }).eq("id", true);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

/** Saves only the rows that changed. Orders already made keep the price they started with. */
export async function savePrices(f: FormData) {
  const supabase = await manager();
  const { data: rows } = await supabase.from("courses").select("id, price_thb, is_published");
  let n = 0;
  for (const c of rows ?? []) {
    const raw = String(f.get(`price-${c.id}`) ?? "").trim();
    if (!/^\d{1,7}$/.test(raw)) continue; // not on the form, or left empty
    const price_thb = Number(raw), is_published = f.get(`pub-${c.id}`) === "on";
    if (price_thb === c.price_thb && is_published === c.is_published) continue;
    const { error } = await supabase.from("courses").update({ price_thb, is_published }).eq("id", c.id);
    if (error) throw new Error(error.message);
    n++;
  }
  revalidatePath("/", "layout");
  redirect(`/teacher/admin/prices?saved=${n}`);
}
