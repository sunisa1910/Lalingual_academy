import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import VocabClass from "@/components/VocabClass";

export const metadata: Metadata = { title: "Vocabulary class | lalingual Academy" };
export const dynamic = "force-dynamic";

/** Full-screen class the teacher shares in the video room. English only: students see it. */
export default async function VocabPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lesson?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase } = await requireProfile("teacher");
  const [{ data: set }, { data: words }, { data: people }, { data: lesson }] = await Promise.all([
    supabase.from("word_sets").select("id, title, role_play").eq("id", id).maybeSingle(),
    supabase.from("words").select("id, word, pos, emoji, meaning, example, note, question").eq("set_id", id).order("position"),
    supabase.from("profiles").select("id, full_name, nickname, email").eq("role", "student").eq("status", "approved").order("full_name"),
    sp.lesson ? supabase.from("lessons").select("courses(enrollments(student_id, status))").eq("id", sp.lesson).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (!set || !words?.length) notFound();
  const enr = (lesson?.courses as unknown as { enrollments: { student_id: string; status: string }[] } | null)?.enrollments;
  const inCourse = enr && new Set(enr.filter((e) => e.status === "active").map((e) => e.student_id));
  const students = (people ?? []).filter((p) => !inCourse?.size || inCourse.has(p.id)).map((p) => ({ id: p.id, name: p.nickname || p.full_name || p.email.split("@")[0] }));
  return <VocabClass setId={id} title={set.title} rolePlay={set.role_play} words={words} students={students} />;
}
