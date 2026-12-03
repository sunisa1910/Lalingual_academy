import { ACTIVITIES, findActivities } from "./activities.ts";
import { FRAMEWORKS } from "./frameworks.ts";
import type { Activity, LessonPlan, Objective, PlanInput, PlanIssue, Skill, Stage } from "./types.ts";

const RECEPTIVE: Skill[] = ["listening", "reading"];
const PRODUCTIVE: Skill[] = ["speaking", "writing"];
const LANGUAGE: Skill[] = ["grammar", "vocabulary", "pronunciation"];

/** Build a complete, editable plan skeleton: stages, timings and suggested activities. */
export function buildPlan(input: PlanInput, bank: Activity[] = ACTIVITIES): LessonPlan {
  const fw = FRAMEWORKS[input.framework];
  let used = 0;
  const stages: Stage[] = fw.stages.map((t, i) => {
    const isLast = i === fw.stages.length - 1;
    const minutes = isLast ? input.minutes - used : Math.max(3, Math.round(input.minutes * t.share));
    used += minutes;
    const wanted = t.prefers.flatMap((p) => (p === "receptive" ? RECEPTIVE : p === "productive" ? PRODUCTIVE : LANGUAGE));
    const skills = input.focus.length ? wanted.filter((s) => input.focus.includes(s)) : wanted;
    const pool = findActivities({
      level: input.level, skills: skills.length ? skills : wanted, oneToOne: input.oneToOne,
      online: input.online, ages: input.ages, maxMinutes: minutes,
    }, bank);
    const byTag = pool.filter((a) => a.tags.includes(t.key));
    const pick = (byTag[0] ?? pool[0]);
    return {
      key: t.key, name: t.name, purpose: t.purpose, minutes,
      interaction: input.oneToOne && t.interaction === "S-S" ? "T-S" : t.interaction,
      activityIds: pick ? [pick.id] : [],
    };
  });

  return {
    version: 1,
    title: input.title,
    level: input.level,
    framework: input.framework,
    minutes: input.minutes,
    ages: input.ages,
    oneToOne: input.oneToOne,
    online: input.online,
    learnerNotes: input.learnerNotes ?? "",
    objectives: input.focus.map<Objective>((skill) => ({ skill, canDo: `Students can … (${skill})` })),
    target: { grammar: [], vocabulary: [], functions: [], ...input.target },
    stages,
    materials: [...new Set(stages.flatMap((s) => s.activityIds).flatMap((id) => bank.find((a) => a.id === id)?.materials ?? []))],
    homework: "",
    assessment: "",
    createdAt: new Date().toISOString(),
  };
}

/** Checks a teacher can act on before the lesson. */
export function checkPlan(plan: LessonPlan, bank: Activity[] = ACTIVITIES): PlanIssue[] {
  const issues: PlanIssue[] = [];
  const total = plan.stages.reduce((n, s) => n + s.minutes, 0);
  if (total !== plan.minutes) issues.push({ severity: "error", message: `Stages add up to ${total} min, lesson is ${plan.minutes} min.` });
  if (!plan.objectives.length) issues.push({ severity: "error", message: "Add at least one objective (\"Students can …\")." });
  plan.objectives.filter((o) => o.canDo.includes("…")).forEach((o) => issues.push({ severity: "warning", message: `Finish the ${o.skill} objective.` }));
  plan.stages.filter((s) => !s.activityIds.length).forEach((s) => issues.push({ severity: "warning", message: `Stage "${s.name}" has no activity.` }));
  for (const s of plan.stages) for (const id of s.activityIds) {
    const a = bank.find((x) => x.id === id);
    if (a && !a.levels.includes(plan.level)) issues.push({ severity: "warning", message: `"${a.title}" is not usually used at ${plan.level}.` });
    if (a && a.minutes > s.minutes) issues.push({ severity: "warning", message: `"${a.title}" needs ~${a.minutes} min but "${s.name}" has ${s.minutes}.` });
  }
  const talk = plan.stages.filter((s) => s.interaction === "T-S").reduce((n, s) => n + s.minutes, 0);
  if (talk / plan.minutes > 0.6) issues.push({ severity: "warning", message: "Teacher-led time is over 60%. Give the student more speaking time." });
  if (!plan.homework.trim()) issues.push({ severity: "warning", message: "No homework set." });
  return issues;
}

/** Minutes spent on each skill, for a quick balance check. */
export function skillBalance(plan: LessonPlan, bank: Activity[] = ACTIVITIES) {
  const out: Partial<Record<Skill, number>> = {};
  for (const s of plan.stages) {
    const acts = s.activityIds.map((id) => bank.find((a) => a.id === id)).filter(Boolean) as Activity[];
    const skills = [...new Set(acts.flatMap((a) => a.skills))];
    for (const k of skills) out[k] = (out[k] ?? 0) + Math.round(s.minutes / Math.max(1, skills.length));
  }
  return out;
}
