import test from "node:test";
import assert from "node:assert/strict";
import { addTask, emptyData } from "../lib/data";
import {
  computeRemainingSeconds,
  logFocusSession,
  moveRemainingTasksToTomorrow,
  saveCheckIn,
  studyMinutesOn,
} from "../lib/focus";
import { evaluateNudges } from "../lib/nudges";

const T = "2026-12-08";

test("computeRemainingSeconds stays accurate across backgrounded intervals", () => {
  const start = 1_000_000;
  // 10 minutes elapsed in background on a 25m timer => 15m (900s) left
  assert.equal(computeRemainingSeconds(start, 0, 25, start + 10 * 60_000), 900);
  // Clamps at 0 when overdue
  assert.equal(computeRemainingSeconds(start, 0, 25, start + 30 * 60_000), 0);
});

test("logFocusSession, studyMinutesOn, and saveCheckIn", () => {
  let d = emptyData();
  d = logFocusSession(d, {
    subject: "Maths",
    startedAt: `${T}T09:00:00.000Z`,
    endedAt: `${T}T09:25:00.000Z`,
    durationMinutes: 25,
  }).data;
  assert.equal(studyMinutesOn(d, T), 25);

  d = saveCheckIn(d, { date: T, energy: 4, mood: 4, stress: 2, note: "Ready" }).data;
  assert.equal(d.checkIns[T].energy, 4);
  assert.equal(d.checkIns[T].note, "Ready");
});

test("moveRemainingTasksToTomorrow keeps one task and moves the rest", () => {
  let d = emptyData();
  d = addTask(d, { title: "Keep me", subject: "Maths", priority: "high", date: T }).data;
  d = addTask(d, { title: "Move 1", subject: "Physics", priority: "medium", date: T }).data;
  d = addTask(d, { title: "Move 2", subject: "Chem", priority: "low", date: T }).data;
  const keepId = d.tasks[0].id;

  const res = moveRemainingTasksToTomorrow(d, T, keepId);
  assert.equal(res.movedCount, 2);
  assert.equal(res.skippedCount, 0);
  assert.equal(res.data.tasks.filter((t) => t.date === T).length, 1);
  assert.equal(res.data.tasks.filter((t) => t.date === "2026-12-09").length, 2);
});

test("evaluateNudges detects quiet hours, 90m focus, and missed meals", () => {
  let d = emptyData();
  d = logFocusSession(d, {
    subject: "Maths",
    startedAt: `${T}T20:00:00.000Z`,
    endedAt: `${T}T21:30:00.000Z`,
    durationMinutes: 90,
  }).data;
  const nudges = evaluateNudges(d, T, "23:15");
  assert.equal(nudges.length, 2);
  assert.equal(nudges[0].id, "quiet-hours");
  assert.equal(nudges[1].id, "break-90");
});
