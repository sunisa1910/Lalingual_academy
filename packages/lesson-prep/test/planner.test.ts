import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlan, checkPlan, skillBalance, toMarkdown } from "../src/index.ts";

test("builds a 60-minute PPP plan whose stages add up", () => {
  const plan = buildPlan({
    title: "Present perfect for experiences", level: "B1", framework: "PPP", minutes: 60,
    ages: "adults", oneToOne: true, online: true, focus: ["grammar", "speaking"],
  });
  assert.equal(plan.stages.reduce((n, s) => n + s.minutes, 0), 60);
  assert.ok(plan.stages.every((s) => s.activityIds.length > 0), "every stage gets an activity");
  assert.ok(!checkPlan(plan).some((i) => i.severity === "error"));
  assert.ok(Object.keys(skillBalance(plan)).length > 0);
  assert.match(toMarkdown(plan), /## Procedure/);
});

test("1:1 lessons never keep student-student interaction", () => {
  const plan = buildPlan({ title: "x", level: "B2", framework: "TBL", minutes: 45, ages: "teens", oneToOne: true, online: true, focus: [] });
  assert.ok(plan.stages.every((s) => s.interaction !== "S-S"));
});

test("checkPlan flags wrong timing", () => {
  const plan = buildPlan({ title: "x", level: "A1", framework: "ESA", minutes: 30, ages: "kids", oneToOne: false, online: true, focus: ["vocabulary"] });
  plan.stages[0].minutes += 5;
  assert.ok(checkPlan(plan).some((i) => i.severity === "error"));
});
