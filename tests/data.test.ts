import test from "node:test";
import assert from "node:assert/strict";
import { addTask, deleteTask, demoData, emptyData, rescheduleTask, summary, tasksOn, toggleRoutine, toggleTask, unfinishedBefore, updateSettings, updateTask } from "../lib/data";
import { migrateV1ToV2, migrateV2ToV3, sanitize } from "../lib/storage";
import { AppDataV1 } from "../lib/types";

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

test("migrates v1 data to v2 without losing tasks, moves, or routines", () => {
  const v1: AppDataV1 = {
    version: 1,
    tasks: [
      {
        id: "t1",
        title: "Revise Calculus",
        subject: "Maths",
        priority: "high",
        date: "2026-12-08",
        originalDate: "2026-12-06",
        completed: false,
        createdAt: "2026-12-06T10:00:00.000Z",
        moves: [{ from: "2026-12-06", to: "2026-12-08", at: "2026-12-07T08:00:00.000Z" }],
      },
    ],
    routines: {
      "2026-12-07": { water: true, meals: false, breaks: true, sleep: true },
    },
  };
  const v2 = migrateV1ToV2(v1);
  assert.equal(v2.version, 2);
  assert.equal(v2.tasks.length, 1);
  assert.equal(v2.tasks[0].originalDate, "2026-12-06");
  assert.equal(v2.tasks[0].moves.length, 1);
  assert.equal(v2.routines["2026-12-07"].water, true);
  assert.equal(v2.routines["2026-12-07"].sleep, true);
  assert.equal(v2.settings.dailyLimit, 3);
  // sanitize auto-migrates v1 payloads to current v3
  const migratedV3 = sanitize(v1);
  assert.equal(migratedV3.version, 3);
  assert.equal(migratedV3.tasks[0].originalDate, "2026-12-06");
  assert.equal(migrateV2ToV3(v2).version, 3);
});

test("daily limit is configurable between 2 and 5", () => {
  let d = updateSettings(emptyData(), { dailyLimit: 4 }).data;
  for (let i = 0; i < 4; i++) d = add(d, `t${i}`).data;
  assert.equal(tasksOn(d, T).length, 4);
  assert.ok(add(d, "fifth").error);
  const clamped = updateSettings(emptyData(), { dailyLimit: 10 }).data;
  assert.equal(clamped.settings.dailyLimit, 5);
});
