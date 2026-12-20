"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";

const ok = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function saveStudentNotes(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const student_id = String(f.get("student_id"));
  ok((await supabase.from("student_notes").upsert({ student_id, notes: String(f.get("notes") ?? "") })).error);
  revalidatePath(`/teacher/students/${student_id}`);
}

export async function issueCertificate(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const student_id = String(f.get("student_id")), course_id = String(f.get("course_id"));
  const { data: c } = await supabase.from("courses").select("title, level").eq("id", course_id).single();
  if (!c) throw new Error("ไม่พบคอร์ส");
  ok((await supabase.from("certificates").insert({
    student_id, course_id, course_title: c.title, level: c.level,
    student_name: String(f.get("student_name") ?? "").trim() || "Student",
  })).error);
  revalidatePath(`/teacher/students/${student_id}`);
}

export async function revokeCertificate(id: string, studentId: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("certificates").delete().eq("id", id)).error);
  revalidatePath(`/teacher/students/${studentId}`);
}
