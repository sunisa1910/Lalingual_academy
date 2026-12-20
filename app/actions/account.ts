"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";

export async function resetCalendarToken() {
  const { supabase } = await requireProfile();
  const { error } = await supabase.rpc("new_calendar_token");
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function resetFamilyCode() {
  const { supabase } = await requireProfile("student");
  const { error } = await supabase.rpc("new_family_code");
  if (error) throw new Error(error.message);
  revalidatePath("/student/profile");
}

export async function updateMyProfile(f: FormData) {
  const { supabase, profile } = await requireProfile();
  const s = (k: string) => String(f.get(k) ?? "").trim().slice(0, 300);
  const { error } = await supabase.from("profiles").update({
    full_name: s("full_name"), nickname: s("nickname"), phone: s("phone"), line_id: s("line_id"),
    school_level: s("school_level"), learning_goal: s("learning_goal"),
  }).eq("id", profile.id);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}
