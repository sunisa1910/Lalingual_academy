// Placement test: shared types and scoring (no answers here; the question bank is server-only).
import type { Level } from "@/lib/course-catalog";

export type TestVersion = "kids" | "standard";
export type TestSkill = "vocabulary" | "grammar" | "reading" | "listening";

/** What the browser receives. The correct option is never sent. */
export type PublicQuestion = {
  id: string; level: Level; skill: TestSkill; prompt: string;
  picture?: string; passage?: string; say?: string; options: string[];
};
export type Scores = {
  levels: { level: Level; correct: number; total: number }[];
  skills: { skill: TestSkill; correct: number; total: number }[];
  correct: number; total: number;
};

export const LADDER: Level[] = ["PreA1", "A1", "A2", "B1", "B2", "C1"];
export const SKILL_TH: Record<TestSkill, string> = {
  vocabulary: "คำศัพท์", grammar: "ไวยากรณ์", reading: "การอ่าน", listening: "การฟัง",
};
export const VERSION_TH: Record<TestVersion, string> = { kids: "ชุดเด็ก", standard: "ชุดวัยรุ่น/ผู้ใหญ่" };
export const versionForAge = (age: number): TestVersion => (age <= 10 ? "kids" : "standard");
export const PASS = 4; // of 6 questions per level

/** Highest level passed with every level below it passed too. Failing the first level = Pre-A1. */
export function placeLevel(levels: Scores["levels"]): Level {
  let result: Level = "PreA1";
  for (const l of levels) {
    if (l.correct < PASS) break;
    result = l.level;
  }
  return result;
}
