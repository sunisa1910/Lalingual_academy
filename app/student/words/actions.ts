"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";

export async function answer(word: string, right: boolean) {
  const { supabase } = await requireProfile("student");
  return !(await supabase.rpc("review_word", { p_word: word, p_ok: right })).error;
}
export async function writeSentence(word_id: string, sentence: string) {
  const { supabase, profile } = await requireProfile("student");
  const text = sentence.trim().slice(0, 500);
  if (!text) return false;
  const { error } = await supabase.from("word_sentences").insert({ student_id: profile.id, word_id, sentence: text });
  return !error;
}
export async function refresh() { revalidatePath("/student", "layout"); }
