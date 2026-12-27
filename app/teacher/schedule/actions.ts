"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { requireProfile } from "@/lib/auth";
import { googleEvents, syncGoogle } from "@/lib/google-calendar";
import { fromThai } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const ok = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
const done = () => { revalidatePath("/teacher/schedule"); revalidatePath("/teacher"); };

/** Open one or more back-to-back slots, optionally repeated weekly. Overlapping times are skipped. */
export async function addSlots(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const date = str(f, "date"), time = str(f, "time");
  const minutes = Math.min(240, Math.max(15, Number(str(f, "minutes")) || 60));
  const count = Math.min(12, Math.max(1, Number(str(f, "count")) || 1));
  const weeks = Math.min(12, Math.max(1, Number(str(f, "weeks")) || 1));
  const course_id = str(f, "course_id") || null;
  if (!date || !time) return;

  const wanted: { starts_at: string; ends_at: string; course_id: string | null }[] = [];
  const first = fromThai(date, time).getTime();
  for (let w = 0; w < weeks; w++) {
    for (let i = 0; i < count; i++) {
      const s = first + w * 7 * 86400_000 + i * minutes * 60_000;
      wanted.push({ starts_at: new Date(s).toISOString(), ends_at: new Date(s + minutes * 60_000).toISOString(), course_id });
    }
  }
  const { data: existing } = await supabase.from("class_slots").select("starts_at, ends_at").neq("status", "closed")
    .lt("starts_at", wanted.at(-1)!.ends_at).gt("ends_at", wanted[0].starts_at);
  const own = await googleEvents(supabase, new Date(wanted[0].starts_at), new Date(wanted.at(-1)!.ends_at));
  const busy = [...(existing ?? []), ...own.filter((e) => !e.allDay)].map((b) => [+new Date(b.starts_at), +new Date(b.ends_at)]);
  const clash = (a: { starts_at: string; ends_at: string }) => busy.some(([s, e]) => +new Date(a.starts_at) < e && s < +new Date(a.ends_at));
  const rows = wanted.filter((a) => !clash(a) && new Date(a.starts_at) > new Date());
  if (rows.length) ok((await supabase.from("class_slots").insert(rows)).error);
  done();
}

export async function deleteSlot(id: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("class_slots").delete().eq("id", id).neq("status", "booked")).error);
  done();
}

export async function setSlotClosed(id: string, closed: boolean) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("class_slots").update({ status: closed ? "closed" : "open" }).eq("id", id).neq("status", "booked")).error);
  done();
}

export async function assignStudent(f: FormData) {
  const { supabase, profile } = await requireProfile("teacher");
  const id = str(f, "id"), student_id = str(f, "student_id");
  if (!student_id) return;
  ok((await supabase.from("class_slots").update({
    status: "booked", student_id, booked_by: profile.id, booked_at: new Date().toISOString(), topic: str(f, "topic"),
  }).eq("id", id).eq("status", "open")).error);
  after(syncGoogle);
  done();
}

export async function cancelSlotBooking(id: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.rpc("cancel_booking", { slot: id })).error);
  after(syncGoogle);
  done();
}

export async function saveReport(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const id = str(f, "id");
  const att = str(f, "attended");
  ok((await supabase.from("class_slots").update({
    report: str(f, "report"),
    attended: att === "yes" ? true : att === "no" ? false : null,
  }).eq("id", id)).error);
  done();
}
