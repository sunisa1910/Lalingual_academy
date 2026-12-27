"use server";
import { cookies } from "next/headers";
import { SRC_COOKIE, readSource } from "@/lib/campaign";
import { createClient } from "@/lib/supabase/server";
import { levelIndex, type Level } from "@/lib/course-catalog";
import { placeLevel, versionForAge, type Scores } from "@/lib/placement";
import { score } from "@/lib/placement-bank";

export type TestResult = {
  level: Level; scores: Scores; saved: boolean; problem?: string;
  courses: { id: string; title: string; subtitle: string }[];
};

/** Scores on the server, so correct answers never reach the browser. */
export async function submitTest(input: {
  token: string | null; name: string; age: number; contact: string; writing: string; answers: Record<string, string>;
}): Promise<TestResult> {
  const age = Math.round(Number(input.age));
  const name = String(input.name ?? "").trim();
  if (!name || !(age >= 3 && age <= 99)) throw new Error("ข้อมูลไม่ครบ");
  const version = versionForAge(age);
  const scores = score(version, input.answers ?? {});
  const level = placeLevel(scores.levels);

  const from = readSource((await cookies()).get(SRC_COOKIE)?.value);
  const supabase = await createClient();
  const [{ error }, { data: published }] = await Promise.all([
    supabase.rpc("submit_placement", {
      invite: input.token, p_name: name, p_age: age, p_contact: String(input.contact ?? ""),
      p_version: version, p_level: level, p_scores: scores, p_writing: String(input.writing ?? ""), p_source: from.source, p_campaign: from.campaign,
    }),
    supabase.from("courses").select("id, title, subtitle, age_min, age_max, level_from, level_to").eq("is_published", true),
  ]);
  const li = levelIndex(level);
  const courses = (published ?? []).filter((c) =>
    c.level_from && levelIndex(c.level_from) <= li && li <= levelIndex(c.level_to || c.level_from) &&
    (c.age_min ?? 0) <= age && age <= (c.age_max ?? 99),
  ).slice(0, 4).map(({ id, title, subtitle }) => ({ id, title, subtitle }));
  // The learner still sees the result if saving fails (e.g. database unavailable).
  return { level, scores, courses, saved: !error, problem: error?.code === "P0001" ? error.message : undefined };
}
