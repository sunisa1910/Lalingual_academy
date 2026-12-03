import type { Framework, Interaction } from "./types.ts";

export interface StageTemplate {
  key: string;
  name: string;
  purpose: string;
  share: number;          // fraction of lesson time
  interaction: Interaction;
  /** Skills this stage normally practises, used to pick activities. */
  prefers: ("receptive" | "productive" | "language")[];
}

/** Stage shapes and time split for each framework. Shares sum to 1. */
export const FRAMEWORKS: Record<Framework, { label: string; when: string; stages: StageTemplate[] }> = {
  PPP: {
    label: "Present – Practise – Produce",
    when: "New grammar or vocabulary, lower levels, kids",
    stages: [
      { key: "warmup", name: "Warm-up", purpose: "Settle in, activate what students know", share: 0.1, interaction: "T-S", prefers: ["productive"] },
      { key: "present", name: "Present", purpose: "Show the new language in context and check meaning", share: 0.25, interaction: "T-S", prefers: ["language", "receptive"] },
      { key: "practise", name: "Controlled practice", purpose: "Accurate use with support", share: 0.3, interaction: "individual", prefers: ["language"] },
      { key: "produce", name: "Freer practice", purpose: "Use the language for real communication", share: 0.25, interaction: "S-S", prefers: ["productive"] },
      { key: "wrapup", name: "Wrap-up & feedback", purpose: "Review errors, set homework", share: 0.1, interaction: "T-S", prefers: ["language"] },
    ],
  },
  TTT: {
    label: "Test – Teach – Test",
    when: "Students partly know the language; find gaps first",
    stages: [
      { key: "warmup", name: "Warm-up", purpose: "Context and interest", share: 0.1, interaction: "T-S", prefers: ["productive"] },
      { key: "test1", name: "Test 1", purpose: "Diagnostic task to reveal gaps", share: 0.2, interaction: "S-S", prefers: ["productive"] },
      { key: "teach", name: "Teach", purpose: "Clarify the problems seen in Test 1", share: 0.3, interaction: "T-S", prefers: ["language"] },
      { key: "test2", name: "Test 2", purpose: "Similar task to show improvement", share: 0.3, interaction: "S-S", prefers: ["productive"] },
      { key: "wrapup", name: "Wrap-up & feedback", purpose: "Compare results, set homework", share: 0.1, interaction: "T-S", prefers: ["language"] },
    ],
  },
  TBL: {
    label: "Task-based learning",
    when: "Fluency, real-life tasks, B1 and up",
    stages: [
      { key: "pretask", name: "Pre-task", purpose: "Introduce topic and useful language", share: 0.15, interaction: "T-S", prefers: ["receptive"] },
      { key: "task", name: "Task", purpose: "Students complete a real task", share: 0.3, interaction: "S-S", prefers: ["productive"] },
      { key: "report", name: "Planning & report", purpose: "Prepare and present the outcome", share: 0.2, interaction: "group", prefers: ["productive"] },
      { key: "focus", name: "Language focus", purpose: "Study language from the task", share: 0.25, interaction: "T-S", prefers: ["language"] },
      { key: "wrapup", name: "Wrap-up", purpose: "Feedback and homework", share: 0.1, interaction: "T-S", prefers: ["language"] },
    ],
  },
  ESA: {
    label: "Engage – Study – Activate",
    when: "Flexible general English, kids and teens",
    stages: [
      { key: "engage", name: "Engage", purpose: "Get students interested and talking", share: 0.2, interaction: "T-S", prefers: ["productive"] },
      { key: "study", name: "Study", purpose: "Focus on language form and meaning", share: 0.35, interaction: "individual", prefers: ["language", "receptive"] },
      { key: "activate", name: "Activate", purpose: "Use all the language they know", share: 0.35, interaction: "S-S", prefers: ["productive"] },
      { key: "wrapup", name: "Wrap-up", purpose: "Feedback and homework", share: 0.1, interaction: "T-S", prefers: ["language"] },
    ],
  },
  EXAM: {
    label: "Exam skills practice",
    when: "IELTS and test preparation",
    stages: [
      { key: "strategy", name: "Strategy", purpose: "Teach one exam technique", share: 0.2, interaction: "T-S", prefers: ["language"] },
      { key: "model", name: "Model answer", purpose: "Analyse a strong answer", share: 0.15, interaction: "T-S", prefers: ["receptive"] },
      { key: "timed", name: "Timed practice", purpose: "Exam conditions", share: 0.35, interaction: "individual", prefers: ["productive", "receptive"] },
      { key: "feedback", name: "Feedback vs. band descriptors", purpose: "Score and explain how to improve", share: 0.2, interaction: "T-S", prefers: ["language"] },
      { key: "wrapup", name: "Wrap-up", purpose: "Set targeted homework", share: 0.1, interaction: "T-S", prefers: ["language"] },
    ],
  },
};
