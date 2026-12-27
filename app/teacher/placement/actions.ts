"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";

export async function createInvite(f: FormData) {
  const { supabase, profile } = await requireProfile("teacher");
  const student_name = String(f.get("student_name") ?? "").trim().slice(0, 100);
  if (!student_name) return;
  const { error } = await supabase.from("placement_tests")
    .insert({ student_name, token: randomBytes(9).toString("base64url"), created_by: profile.id });
  if (error) throw new Error(error.message);
  revalidatePath("/teacher/placement");
}

export async function deletePlacement(id: string) {
  const { supabase } = await requireProfile("teacher");
  const { error } = await supabase.from("placement_tests").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/teacher/placement");
}
