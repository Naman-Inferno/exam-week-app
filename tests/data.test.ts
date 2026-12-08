import test from "node:test";
import assert from "node:assert/strict";
import { addTask, deleteTask, demoData, emptyData, rescheduleTask, summary, tasksOn, toggleRoutine, toggleTask, unfinishedBefore, updateTask } from "../lib/data";
import { sanitize } from "../lib/storage";

const T = "2026-12-08";
const add = (d = emptyData(), title = "Revise", date = T) => addTask(d, { title, subject: "", priority: "high", date });

test("adds a task and rejects empty or too-long titles", () => {
  assert.equal(add().data.tasks.length, 1);
  assert.ok(add(emptyData(), "   ").error);
  assert.ok(add(emptyData(), "x".repeat(81)).error);
});

test("limits each day to three priorities", () => {
  let d = emptyData();
  for (let i = 0; i < 3; i++) d = add(d, `t${i}`).data;
  const r = add(d, "fourth");
  assert.ok(r.error);
  assert.equal(tasksOn(r.data, T).length, 3);
  assert.equal(add(d, "other day", "2026-12-09").error, undefined);
});

test("edit, toggle and delete", () => {
  let d = add().data;
  const id = d.tasks[0].id;
  d = updateTask(d, id, { title: "New", subject: "Maths", priority: "low" }).data;
  assert.equal(d.tasks[0].title, "New");
  d = toggleTask(d, id).data;
  assert.equal(d.tasks[0].completed, true);
  assert.equal(deleteTask(d, id).data.tasks.length, 0);
});

test("rescheduling keeps original info and logs the move", () => {
  let d = add(emptyData(), "Keep me", "2026-12-07").data;
  const id = d.tasks[0].id;
  assert.equal(unfinishedBefore(d, T).length, 1);
  d = rescheduleTask(d, id, T).data;
  const t = d.tasks[0];
  assert.equal(t.date, T);
  assert.equal(t.originalDate, "2026-12-07");
  assert.equal(t.title, "Keep me");
  assert.deepEqual(t.moves.map((m) => [m.from, m.to]), [["2026-12-07", T]]);
  assert.equal(unfinishedBefore(d, T).length, 0);
});

test("rescheduling is blocked into a full day or for completed tasks", () => {
  let d = emptyData();
  for (let i = 0; i < 3; i++) d = add(d, `t${i}`).data;
  d = add(d, "old", "2026-12-07").data;
  const old = d.tasks.find((t) => t.title === "old")!;
  assert.ok(rescheduleTask(d, old.id, T).error);
  d = toggleTask(d, old.id).data;
  assert.ok(rescheduleTask(d, old.id, "2026-12-09").error);
});

test("routine toggles and progress summary", () => {
  let d = add().data;
  d = toggleTask(d, d.tasks[0].id).data;
  d = toggleRoutine(d, T, "water").data;
  d = toggleRoutine(d, T, "sleep").data;
  const s = summary(d, T);
  assert.deepEqual([s.tasksDone, s.routineDone, s.percent], [1, 2, 60]);
  d = toggleRoutine(d, T, "water").data;
  assert.equal(summary(d, T).routineDone, 1);
});

test("sanitize survives corrupted data, demo data has catch-up tasks", () => {
  assert.equal(sanitize("nonsense").tasks.length, 0);
  assert.equal(sanitize({ tasks: [{ bad: 1 }, null], routines: { x: {} } }).tasks.length, 0);
  assert.ok(unfinishedBefore(demoData(T), T).length >= 3);
});
