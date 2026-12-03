import { ACTIVITIES } from "./activities.ts";
import { FRAMEWORKS } from "./frameworks.ts";
import type { Activity, LessonPlan } from "./types.ts";

/** Printable / shareable lesson plan. Plain Markdown so any platform can render it. */
export function toMarkdown(plan: LessonPlan, bank: Activity[] = ACTIVITIES): string {
  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- —");
  let clock = 0;
  const stages = plan.stages.map((s) => {
    const from = clock; clock += s.minutes;
    const acts = s.activityIds.map((id) => bank.find((a) => a.id === id)).filter(Boolean) as Activity[];
    const body = acts.map((a) => `**${a.title}**\n${a.steps.map((st, i) => `${i + 1}. ${st}`).join("\n")}`).join("\n\n");
    return `### ${from}–${clock} min · ${s.name} (${s.interaction})\n_${s.purpose}_\n\n${body || "_Add an activity_"}${s.teacherNotes ? `\n\n> ${s.teacherNotes}` : ""}`;
  }).join("\n\n");

  return `# ${plan.title}

**Level:** ${plan.level} · **Length:** ${plan.minutes} min · **Framework:** ${FRAMEWORKS[plan.framework].label} · **Format:** ${plan.oneToOne ? "1:1" : "group"}, ${plan.online ? "online" : "in person"} · **Learners:** ${plan.ages}

## Objectives
${list(plan.objectives.map((o) => `${o.canDo} _(${o.skill})_`))}

## Target language
- **Grammar:** ${plan.target.grammar.join(", ") || "—"}
- **Vocabulary:** ${plan.target.vocabulary.join(", ") || "—"}
- **Functions:** ${plan.target.functions.join(", ") || "—"}

## Learner notes
${plan.learnerNotes || "—"}

## Materials
${list(plan.materials)}

## Procedure
${stages}

## Homework
${plan.homework || "—"}

## Assessment
${plan.assessment || "—"}
`;
}
