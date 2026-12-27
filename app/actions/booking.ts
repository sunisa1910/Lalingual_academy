"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireProfile } from "@/lib/auth";
import { syncGoogle } from "@/lib/google-calendar";

const back = (role: string, w: string, msg: string, ok: boolean) =>
  `/${role}/schedule?w=${encodeURIComponent(w)}&${ok ? "ok" : "err"}=${encodeURIComponent(msg)}`;

export async function bookSlot(f: FormData) {
  const { supabase, profile } = await requireProfile();
  const role = profile.role === "parent" ? "parent" : "student";
  const w = String(f.get("w") ?? "0");
  const { error } = await supabase.rpc("book_slot", {
    slot: String(f.get("slot")),
    student: role === "parent" ? String(f.get("student_id") ?? "") || null : null,
    note: String(f.get("topic") ?? "").trim(),
  });
  if (!error) after(syncGoogle);
  revalidatePath(`/${role}`, "layout");
  redirect(back(role, w, error ? error.message : "จองสำเร็จ ดูรายละเอียดได้ที่ 'คาบที่จองไว้'", !error));
}

export async function cancelMyBooking(slot: string, w: string) {
  const { supabase, profile } = await requireProfile();
  const role = profile.role === "parent" ? "parent" : "student";
  const { error } = await supabase.rpc("cancel_booking", { slot });
  if (!error) after(syncGoogle);
  revalidatePath(`/${role}`, "layout");
  redirect(back(role, w, error ? error.message : "ยกเลิกการจองแล้ว", !error));
}
