---
name: english-lesson-prep
description: Prepare an online English lesson plan (CEFR level, PPP/TTT/TBL/ESA/exam framework, timed stages, activities, objectives, homework) using the @lalingual/lesson-prep module. Use when a teacher asks to plan, prepare or check an English lesson.
---

# English lesson prep

Use the `@lalingual/lesson-prep` package (in `packages/lesson-prep`) as the source of truth.
It has no framework or database dependencies, so the same steps work in this website, a
chat agent, a LINE bot or another platform.

## Steps

1. **Collect the brief.** Level (A1–C2), lesson length in minutes, learners (kids, teens, adults),
   one-to-one or group, online or in person, skills to focus on, target grammar/vocabulary/functions,
   and notes on the learner. Ask only for what is missing; default to 60 min, online, 1:1.
2. **Pick the framework** from `FRAMEWORKS` using its `when` hint:
   PPP for new language at lower levels, TTT when students half-know it, TBL for fluency at B1+,
   ESA for flexible general English and kids, EXAM for IELTS-style practice.
3. **Build the draft** with `buildPlan(input)`. It splits time across stages and suggests activities
   from `ACTIVITIES` that fit the level, age, format and stage.
4. **Improve it.** Write concrete "Students can …" objectives (one per focus skill), fill target
   language, add a teacher note per stage, a short homework task and how to assess the objectives.
   If an AI model is available, send `buildRefinePrompt(input, draft)` and parse the JSON reply.
   Keep stage keys and minutes unchanged; only use activity ids that exist in the bank.
5. **Check it** with `checkPlan(plan)`. Fix every `error`; explain any `warning` you leave.
   Use `skillBalance(plan)` to confirm the focus skills get most of the time.
6. **Deliver** with `toMarkdown(plan)` (print, share, save into lesson notes), or store the
   `LessonPlan` JSON when the platform has a `lesson_plans` table.

## Rules

- The teacher always has the final say: present the plan as a draft to edit.
- One-to-one lessons have no student-student pair work; the planner converts it to teacher-student.
- Keep teacher-led time under about 60% so students speak more.
- Do not invent scores, certificates or learner data.
