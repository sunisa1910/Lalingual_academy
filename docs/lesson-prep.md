# Lesson prep module — architecture

Branch: `lesson-prep` (not merged into `main`).

## Goal

Help a teacher prepare an online English lesson in a few minutes, and keep the logic portable
so it can power other products later (another tutoring site, a LINE/Messenger bot, a Claude agent,
a mobile app).

## Layers

```
packages/lesson-prep/          ← portable core (pure TypeScript, zero dependencies)
  src/types.ts                 CEFR levels, skills, Activity, Stage, LessonPlan, PlanInput
  src/frameworks.ts            PPP · TTT · TBL · ESA · EXAM stage templates + time shares
  src/activities.ts            starter activity bank + findActivities()
  src/planner.ts               buildPlan() · checkPlan() · skillBalance()
  src/export.ts                toMarkdown()
  src/ai.ts                    PlanGenerator interface + buildRefinePrompt() (no provider baked in)
  test/planner.test.ts         node --test

skills/english-lesson-prep/    ← agent skill: the same workflow for Claude or any agent

app/teacher/lessons/[id]/plan  ← this website's UI (adapter)
components/PlanBuilder.tsx       uses the core; saves Markdown into lesson_notes

supabase/drafts/lesson_plans.sql  ← phase 2 storage (JSON plans, template library, custom activities)
```

Rule: the core never imports React, Next.js, Supabase or an AI SDK. Each platform writes a thin
adapter for UI, storage and (optionally) the AI provider.

## Flow

1. Teacher opens a lesson → "วางแผนการสอน".
2. Enters level, framework, length, learners, format, focus skills, target language.
3. `buildPlan` creates timed stages with suggested activities.
4. Teacher edits objectives, minutes, activities, notes, homework, assessment.
5. `checkPlan` shows errors and warnings live (timing, missing objectives, level fit, teacher talk time).
6. Save → Markdown into the lesson's teacher notes (no schema change needed today).

## Roadmap

- **Phase 2:** apply `supabase/drafts/lesson_plans.sql`; save JSON plans; template library; duplicate a plan to another lesson.
- **Phase 3:** AI refine via Vercel AI Gateway using `buildRefinePrompt`; worksheet generator (gap-fill, matching) from target vocabulary; export worksheet PDF into lesson files.
- **Phase 4:** after-class report: teacher ticks objectives met → feeds student progress and parent view.
- **Packaging:** publish `@lalingual/lesson-prep` to a private npm registry or a git submodule for other platforms.
