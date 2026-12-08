import test from "node:test";
import assert from "node:assert/strict";
import { addTask, emptyData, toggleRoutine, toggleTask } from "../lib/data";
import { logFocusSession } from "../lib/focus";
import { weeklySummary } from "../lib/insights";

const T = "2026-12-08";

test("weeklySummary computes study minutes, consistency without streak reset, and best time", () => {
  let d = emptyData();
  // Active 3 days ago, missed 2 days ago, active today -> consistencyDays = 2 (no reset!)
  d = toggleRoutine(d, "2026-12-05", "water").data;
  d = addTask(d, { title: "Revise Algebra", subject: "Maths", priority: "high", date: T }).data;
  d = toggleTask(d, d.tasks[0].id).data;

  d = logFocusSession(d, {
    subject: "Maths",
    startedAt: "2026-12-08T09:00:00",
    endedAt: "2026-12-08T09:50:00",
    durationMinutes: 50,
  }).data;
  d = logFocusSession(d, {
    subject: "Physics",
    startedAt: "2026-12-07T10:00:00",
    endedAt: "2026-12-07T10:25:00",
    durationMinutes: 25,
  }).data;

  const w = weeklySummary(d, T);
  assert.equal(w.totalStudyMinutes, 75);
  assert.equal(w.minutesBySubject[0].subject, "Maths");
  assert.equal(w.minutesBySubject[0].minutes, 50);
  assert.equal(w.tasksCompleted, 1);
  assert.equal(w.consistencyDays, 3); // 12-05, 12-07 (focus), 12-08
  assert.equal(w.bestTimeOfDay, "morning");
  assert.ok(w.softInsight.includes("morning"));
});
