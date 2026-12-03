import { ACTIVITIES } from "./activities.ts";
import { FRAMEWORKS } from "./frameworks.ts";
import type { LessonPlan, PlanInput } from "./types.ts";

/**
 * Optional AI step. The package never calls a model itself: each platform plugs in
 * its own provider (Vercel AI Gateway, Claude API, OpenAI, a local model…).
 */
export interface PlanGenerator {
  /** Returns a plan that must still pass checkPlan(); the teacher always reviews it. */
  refine(input: PlanInput, draft: LessonPlan): Promise<LessonPlan>;
}

/** Provider-agnostic prompt. Ask the model to return the same JSON shape as LessonPlan. */
export function buildRefinePrompt(input: PlanInput, draft: LessonPlan) {
  const fw = FRAMEWORKS[input.framework];
  return {
    system:
      "You are an experienced English teacher (CELTA/TESOL trained) preparing an online lesson. " +
      "Improve the draft plan: write specific 'Students can …' objectives, fill target language, " +
      "add teacher notes per stage, a short homework task and how to assess the objectives. " +
      "Keep stage keys, minutes and total time unchanged. Only use activity ids from the provided bank. " +
      "Reply with JSON only, matching the LessonPlan shape of the draft.",
    user: JSON.stringify({
      brief: input,
      framework: { name: fw.label, when: fw.when },
      activityBank: ACTIVITIES.map(({ id, title, skills, levels, minutes }) => ({ id, title, skills, levels, minutes })),
      draft,
    }),
  };
}
