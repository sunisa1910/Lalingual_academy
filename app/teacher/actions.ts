"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const ok = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

// ---------- people ----------
export async function setAccountStatus(id: string, status: "approved" | "rejected") {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("profiles").update({ status }).eq("id", id)).error);
  revalidatePath("/teacher", "layout");
}

export async function linkParent(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const parent_id = str(f, "parent_id"), student_id = str(f, "student_id");
  if (!parent_id || !student_id) return;
  ok((await supabase.from("parent_links").upsert({ parent_id, student_id })).error);
  revalidatePath("/teacher/people");
}

export async function unlinkParent(parent_id: string, student_id: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("parent_links").delete().match({ parent_id, student_id })).error);
  revalidatePath("/teacher/people");
}

// ---------- courses ----------
export async function createCourse(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const { data, error } = await supabase.from("courses")
    .insert({ title: str(f, "title"), level: str(f, "level"), description: str(f, "description") })
    .select("id").single();
  ok(error);
  redirect(`/teacher/courses/${data!.id}`);
}

export async function updateCourse(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const id = str(f, "id");
  ok((await supabase.from("courses")
    .update({
      title: str(f, "title"), level: str(f, "level"), description: str(f, "description"),
      price_thb: Math.max(0, Math.round(Number(str(f, "price_thb")) || 0)),
      is_published: f.get("is_published") === "on",
    })
    .eq("id", id)).error);
  revalidatePath(`/teacher/courses/${id}`);
}

export async function deleteCourse(id: string) {
  const { supabase } = await requireProfile("teacher");
  const { data: files } = await supabase.from("lesson_files").select("storage_path, lessons!inner(course_id)").eq("lessons.course_id", id);
  if (files?.length) await supabase.storage.from("course-files").remove(files.map((x) => x.storage_path));
  ok((await supabase.from("courses").delete().eq("id", id)).error);
  redirect("/teacher/courses");
}

// ---------- lessons ----------
export async function createLesson(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const course_id = str(f, "course_id");
  const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", course_id);
  ok((await supabase.from("lessons").insert({ course_id, title: str(f, "title"), position: count ?? 0 })).error);
  revalidatePath(`/teacher/courses/${course_id}`);
}

export async function setLessonStatus(id: string, courseId: string, status: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("lessons").update({ status }).eq("id", id)).error);
  revalidatePath(`/teacher/courses/${courseId}`);
  revalidatePath("/teacher");
}

export async function setLessonVisible(id: string, visible: boolean, courseId: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("lessons").update({ visible_to_students: visible }).eq("id", id)).error);
  revalidatePath(`/teacher/courses/${courseId}`);
}

export async function moveLesson(id: string, courseId: string, dir: -1 | 1) {
  const { supabase } = await requireProfile("teacher");
  const { data: rows } = await supabase.from("lessons").select("id, position").eq("course_id", courseId).order("position");
  if (!rows) return;
  const i = rows.findIndex((r) => r.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await Promise.all(rows.map((r, k) => supabase.from("lessons").update({ position: k }).eq("id", r.id)));
  revalidatePath(`/teacher/courses/${courseId}`);
}

export async function updateLesson(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const id = str(f, "id");
  const when = str(f, "scheduled_at");
  ok((await supabase.from("lessons").update({
    title: str(f, "title"),
    content: str(f, "content"),
    status: str(f, "status"),
    visible_to_students: f.get("visible") === "on",
    scheduled_at: when ? new Date(`${when}:00${str(f, "tz")}`).toISOString() : null,
  }).eq("id", id)).error);
  ok((await supabase.from("lesson_notes").upsert({ lesson_id: id, notes: str(f, "notes") })).error);
  revalidatePath(`/teacher/lessons/${id}`);
}

export async function deleteLesson(id: string, courseId: string) {
  const { supabase } = await requireProfile("teacher");
  const { data: files } = await supabase.from("lesson_files").select("storage_path").eq("lesson_id", id);
  if (files?.length) await supabase.storage.from("course-files").remove(files.map((x) => x.storage_path));
  ok((await supabase.from("lessons").delete().eq("id", id)).error);
  redirect(`/teacher/courses/${courseId}`);
}

// ---------- files ----------
export async function setFileVisible(id: string, visible: boolean, lessonId: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("lesson_files").update({ visible_to_students: visible }).eq("id", id)).error);
  revalidatePath(`/teacher/lessons/${lessonId}`);
}

export async function deleteFile(id: string, lessonId: string) {
  const { supabase } = await requireProfile("teacher");
  const { data } = await supabase.from("lesson_files").select("storage_path").eq("id", id).single();
  if (data) await supabase.storage.from("course-files").remove([data.storage_path]);
  ok((await supabase.from("lesson_files").delete().eq("id", id)).error);
  revalidatePath(`/teacher/lessons/${lessonId}`);
}

// ---------- enrolments ----------
export async function inviteStudent(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const course_id = str(f, "course_id"), student_id = str(f, "student_id");
  if (!student_id) return;
  ok((await supabase.from("enrollments").upsert({ course_id, student_id, status: "invited" })).error);
  revalidatePath(`/teacher/courses/${course_id}`);
}

export async function removeEnrollment(course_id: string, student_id: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("enrollments").delete().match({ course_id, student_id })).error);
  revalidatePath(`/teacher/courses/${course_id}`);
}

// ---------- payments ----------
export async function approvePayment(id: string) {
  const { supabase } = await requireProfile("teacher");
  const { data: p, error } = await supabase.from("payments").select("course_id, student_id").eq("id", id).single();
  ok(error);
  ok((await supabase.from("enrollments").upsert({ course_id: p!.course_id, student_id: p!.student_id, status: "active" })).error);
  ok((await supabase.from("payments").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("id", id)).error);
  revalidatePath("/teacher", "layout");
}

export async function rejectPayment(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("payments")
    .update({ status: "rejected", note: str(f, "note"), reviewed_at: new Date().toISOString() })
    .eq("id", str(f, "id"))).error);
  revalidatePath("/teacher", "layout");
}

export async function savePaymentSettings(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("payment_settings").update({
    promptpay_id: str(f, "promptpay_id").replace(/[^0-9]/g, ""),
    account_name: str(f, "account_name"),
    note: str(f, "note"),
    updated_at: new Date().toISOString(),
  }).eq("id", true)).error);
  revalidatePath("/teacher/settings");
}

// ---------- roles (manager only) ----------
export async function setRole(id: string, role: string) {
  const { supabase, profile } = await requireProfile("teacher");
  if (profile.role !== "manager") throw new Error("Managers only");
  if (!["manager", "teacher", "student", "parent"].includes(role)) throw new Error("Bad role");
  ok((await supabase.from("profiles").update({ role }).eq("id", id)).error);
  revalidatePath("/teacher/team");
}

// ---------- lesson plans (lesson-prep module) ----------
export async function saveLessonPlan(lessonId: string, markdown: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("lesson_notes").upsert({ lesson_id: lessonId, notes: markdown })).error);
  revalidatePath(`/teacher/lessons/${lessonId}`);
}
