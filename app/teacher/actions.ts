"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { syncGoogle } from "@/lib/google-calendar";
import { requireProfile } from "@/lib/auth";
import { readySetFor } from "@/lib/word-sets";
import { blueprint, suggestedPrice, SKILLS, LEVELS, TRACKS, FORMATS } from "@/lib/course-catalog";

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

const num = (f: FormData, k: string) => { const v = str(f, k); return v === "" ? null : Math.round(Number(v)) || null; };
const pick = (v: string, allowed: string[], fallback = "") => (allowed.includes(v) ? v : fallback);

export async function updateCourse(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const id = str(f, "id");
  const skillKeys = SKILLS.map((x) => x.key) as string[];
  const levels = LEVELS.map((x) => x.key) as string[];
  ok((await supabase.from("courses")
    .update({
      title: str(f, "title"), subtitle: str(f, "subtitle"), level: str(f, "level"), description: str(f, "description"),
      price_thb: Math.max(0, Math.round(Number(str(f, "price_thb")) || 0)),
      is_published: f.get("is_published") === "on",
      track: pick(str(f, "track"), TRACKS.map((x) => x.key)),
      age_min: num(f, "age_min"), age_max: num(f, "age_max"),
      level_from: pick(str(f, "level_from"), levels), level_to: pick(str(f, "level_to"), levels),
      skills: f.getAll("skills").map(String).filter((k) => skillKeys.includes(k)),
      format: pick(str(f, "format"), FORMATS.map((x) => x.key), "one_to_one"),
      minutes_per_lesson: Math.min(240, Math.max(10, num(f, "minutes_per_lesson") ?? 60)),
      duration_weeks: num(f, "duration_weeks"),
      outcomes: str(f, "outcomes").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 10),
    })
    .eq("id", id)).error);
  revalidatePath(`/teacher/courses/${id}`);
}

/** Turn a course blueprint into a real (unpublished) course with units and lessons. */
export async function createCourseFromTemplate(key: string) {
  const { supabase } = await requireProfile("teacher");
  const b = blueprint(key);
  if (!b) throw new Error("ไม่พบแม่แบบ");
  const lv = (k: string) => LEVELS.find((x) => x.key === k)?.label.split(" (")[1]?.replace(")", "") ?? k;
  const { data: c, error } = await supabase.from("courses").insert({
    title: b.title, subtitle: b.subtitle, description: b.description, track: b.track,
    level: b.levels[0] === b.levels[1] ? lv(b.levels[0]) : `${lv(b.levels[0])}–${lv(b.levels[1])}`,
    age_min: b.ages[0], age_max: b.ages[1], level_from: b.levels[0], level_to: b.levels[1],
    skills: b.skills, format: b.format, minutes_per_lesson: b.minutes, duration_weeks: b.weeks,
    outcomes: b.outcomes, template_key: b.key, price_thb: suggestedPrice(b),
  }).select("id").single();
  ok(error);
  const { data: units, error: uErr } = await supabase.from("course_units").insert(
    b.units.map((u, i) => ({ course_id: c!.id, position: i, title: u.title, goal: u.goal, skills: u.skills })),
  ).select("id, position");
  ok(uErr);
  // Vocabulary lessons come with their word set attached.
  const setOf = new Map<string, string>();
  for (const title of b.units.flatMap((u) => u.lessons)) {
    const r = readySetFor(title);
    if (!r) continue;
    const { data: have } = await supabase.from("word_sets").select("id").eq("template_key", r.key).limit(1).maybeSingle();
    if (have) { setOf.set(title, have.id); continue; }
    const { data: s, error: sErr } = await supabase.from("word_sets").insert({ title: r.title, level: r.level, template_key: r.key, role_play: r.rolePlay }).select("id").single();
    ok(sErr);
    ok((await supabase.from("words").insert(r.words.map((w, position) => ({ ...w, position, set_id: s!.id })))).error);
    setOf.set(title, s!.id);
  }
  let pos = 0;
  const lessons = b.units.flatMap((u, i) => u.lessons.map((title) => ({
    course_id: c!.id, unit_id: units!.find((x) => x.position === i)!.id, title, skills: u.skills, position: pos++, word_set_id: setOf.get(title) ?? null,
  })));
  ok((await supabase.from("lessons").insert(lessons)).error);
  redirect(`/teacher/courses/${c!.id}?new=1`);
}

// ---------- units ----------
export async function createUnit(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const course_id = str(f, "course_id");
  const { count } = await supabase.from("course_units").select("id", { count: "exact", head: true }).eq("course_id", course_id);
  ok((await supabase.from("course_units").insert({ course_id, title: str(f, "title"), goal: str(f, "goal"), position: count ?? 0 })).error);
  revalidatePath(`/teacher/courses/${course_id}`);
}

export async function updateUnit(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const course_id = str(f, "course_id");
  ok((await supabase.from("course_units").update({ title: str(f, "title"), goal: str(f, "goal") }).eq("id", str(f, "id"))).error);
  revalidatePath(`/teacher/courses/${course_id}`);
}

export async function deleteUnit(id: string, courseId: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("course_units").delete().eq("id", id)).error); // lessons stay, unit_id → null
  revalidatePath(`/teacher/courses/${courseId}`);
}

export async function moveUnit(id: string, courseId: string, dir: -1 | 1) {
  const { supabase } = await requireProfile("teacher");
  const { data: rows } = await supabase.from("course_units").select("id, position").eq("course_id", courseId).order("position");
  if (!rows) return;
  const i = rows.findIndex((r) => r.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await Promise.all(rows.map((r, k) => supabase.from("course_units").update({ position: k }).eq("id", r.id)));
  revalidatePath(`/teacher/courses/${courseId}`);
}

export async function setLessonUnit(id: string, courseId: string, unitId: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("lessons").update({ unit_id: unitId || null }).eq("id", id)).error);
  revalidatePath(`/teacher/courses/${courseId}`);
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
  ok((await supabase.from("lessons").insert({ course_id, title: str(f, "title"), position: count ?? 0, unit_id: str(f, "unit_id") || null })).error);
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
  const { data: all } = await supabase.from("lessons").select("id, position, unit_id").eq("course_id", courseId).order("position");
  if (!all) return;
  const me = all.find((r) => r.id === id);
  if (!me) return;
  const rows = all.filter((r) => r.unit_id === me.unit_id); // move within the same unit
  const i = rows.findIndex((r) => r.id === id), j = i + dir;
  if (j < 0 || j >= rows.length) return;
  const other = rows[j];
  await Promise.all([
    supabase.from("lessons").update({ position: other.position }).eq("id", me.id),
    supabase.from("lessons").update({ position: me.position }).eq("id", other.id),
  ]);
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
  const { data: p, error } = await supabase.from("payments").select("course_id, student_id, order_id").eq("id", id).single();
  ok(error);
  // With an order, the database opens the course and books the held times itself.
  if (!p!.order_id) ok((await supabase.from("enrollments").upsert({ course_id: p!.course_id, student_id: p!.student_id, status: "active" })).error);
  ok((await supabase.from("payments").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("id", id).eq("status", "pending")).error);
  after(syncGoogle);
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
