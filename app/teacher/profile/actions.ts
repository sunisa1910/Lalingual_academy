"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { syncGoogle } from "@/lib/google-calendar";

export async function saveTeacherProfile(f: FormData) {
  const { supabase, profile } = await requireProfile("teacher");
  const s = (k: string, n: number) => String(f.get(k) ?? "").trim().slice(0, n);
  const { error } = await supabase.from("profiles").update({
    full_name: s("full_name", 100), headline: s("headline", 160), bio: s("bio", 1500), qualifications: s("qualifications", 1000),
  }).eq("id", profile.id);
  if (error) throw new Error(error.message);
  revalidatePath("/teacher", "layout");
}

export async function connectGoogle(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const { error } = await supabase.from("calendar_settings")
    .update({ google_calendar_id: String(f.get("calendar") ?? "").trim().slice(0, 200), last_error: "", last_synced_at: null }).eq("id", true);
  if (error) throw new Error(error.message);
  await syncGoogle();
  revalidatePath("/teacher", "layout");
}

export async function syncNow() {
  await requireProfile("teacher");
  await syncGoogle();
  revalidatePath("/teacher", "layout");
}
