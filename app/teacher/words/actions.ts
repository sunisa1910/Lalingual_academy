"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { READY_SETS, markWord, parseWords } from "@/lib/word-sets";

const str = (f: FormData, k: string, n = 300) => String(f.get(k) ?? "").trim().slice(0, n);
const ok = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function addReadySet(key: string) {
  const { supabase } = await requireProfile("teacher");
  const r = READY_SETS.find((s) => s.key === key);
  if (!r) throw new Error("ไม่พบชุดคำ");
  const { data, error } = await supabase.from("word_sets").insert({ title: r.title, level: r.level, template_key: r.key, role_play: r.rolePlay }).select("id").single();
  ok(error);
  ok((await supabase.from("words").insert(r.words.map((w, position) => ({ ...w, position, set_id: data!.id })))).error);
  redirect(`/teacher/words/${data!.id}`);
}
export async function createSet(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const words = parseWords(str(f, "words", 20000));
  const { data, error } = await supabase.from("word_sets").insert({ title: str(f, "title", 120) || "New set", level: str(f, "level", 20) }).select("id").single();
  ok(error);
  if (words.length) ok((await supabase.from("words").insert(words.map((w, position) => ({ ...w, position, set_id: data!.id })))).error);
  redirect(`/teacher/words/${data!.id}`);
}
export async function addWords(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const set_id = str(f, "set_id"), words = parseWords(str(f, "words", 20000));
  if (!words.length) return;
  const { data: last } = await supabase.from("words").select("position").eq("set_id", set_id).order("position", { ascending: false }).limit(1).maybeSingle();
  ok((await supabase.from("words").insert(words.map((w, i) => ({ ...w, set_id, position: (last?.position ?? -1) + 1 + i })))).error);
  revalidatePath(`/teacher/words/${set_id}`);
}
export async function saveWord(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const word = str(f, "word", 80);
  if (!word) return;
  ok((await supabase.from("words").update({
    word, emoji: str(f, "emoji", 16), meaning: str(f, "meaning"), example: markWord(str(f, "example"), word), note: str(f, "note", 200), question: str(f, "question"),
  }).eq("id", str(f, "id"))).error);
  revalidatePath(`/teacher/words/${str(f, "set_id")}`);
}
export async function deleteWord(id: string, setId: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("words").delete().eq("id", id)).error);
  revalidatePath(`/teacher/words/${setId}`);
}
export async function saveRolePlay(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const part = (k: string) => str(f, k).replace(/\|/g, "/");
  const role_play = part("situation") ? [part("situation"), part("a"), part("b")].join(" | ") : "";
  ok((await supabase.from("word_sets").update({ role_play }).eq("id", str(f, "id"))).error);
  revalidatePath(`/teacher/words/${str(f, "id")}`);
}
export async function deleteSet(id: string) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("word_sets").delete().eq("id", id)).error);
  redirect("/teacher/words");
}
export async function setLessonWords(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  const id = str(f, "lesson_id");
  ok((await supabase.from("lessons").update({ word_set_id: str(f, "word_set_id") || null }).eq("id", id)).error);
  revalidatePath(`/teacher/lessons/${id}`);
}
export async function checkSentence(f: FormData) {
  const { supabase } = await requireProfile("teacher");
  ok((await supabase.from("word_sentences").update({ feedback: str(f, "feedback", 500), checked_at: new Date().toISOString() }).eq("id", str(f, "id"))).error);
  revalidatePath("/teacher/words");
}

// ---- used live from the class screen: return a message instead of throwing, so the class goes on
export async function dueWords(student: string) {
  const { supabase } = await requireProfile("teacher");
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const { data } = await supabase.from("word_reviews").select("words(id, word, pos, emoji, meaning, example, note, question)")
    .eq("student_id", student).lte("due_on", today).order("due_on").limit(10);
  return (data ?? []).map((r) => r.words as unknown as import("@/components/VocabClass").Word).filter(Boolean);
}
export async function answerFor(student: string, word: string, right: boolean) {
  const { supabase } = await requireProfile("teacher");
  return !(await supabase.rpc("review_word", { p_word: word, p_ok: right, p_student: student })).error;
}
export async function saveClassSentence(student_id: string, word_id: string, sentence: string, feedback: string) {
  const { supabase } = await requireProfile("teacher");
  return !(await supabase.from("word_sentences").insert({ student_id, word_id, sentence: sentence.slice(0, 500), feedback: feedback.slice(0, 500), checked_at: new Date().toISOString() })).error;
}
export async function finishClass(set: string, students: string[], known: string[]) {
  const { supabase } = await requireProfile("teacher");
  return !(await supabase.rpc("finish_word_class", { p_set: set, p_students: students, p_known: known })).error;
}
