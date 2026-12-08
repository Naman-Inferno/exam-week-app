import assert from "node:assert/strict";
import test from "node:test";
import { addTask, deleteTask, emptyData } from "../lib/data";
import { mergeAppData, trackChangesAndTombstones, validateServerPayload } from "../lib/db/sync";

const T = "2026-12-08";

test("mergeAppData uses per-record last-write-wins and propagates soft-delete tombstones", () => {
  let local = addTask(emptyData(), { title: "Local task", subject: "Maths", priority: "high", date: T }).data;
  local = trackChangesAndTombstones(emptyData(), local, "2026-12-08T10:00:00.000Z");

  // Remote has newer edit of the same task
  const remoteUpdated = {
    ...local,
    tasks: [{ ...local.tasks[0], title: "Updated on phone", updatedAt: "2026-12-08T11:00:00.000Z" }],
  };
  const merged = mergeAppData(local, remoteUpdated);
  assert.equal(merged.tasks[0].title, "Updated on phone");

  // Local deletes the task at 12:00 -> tombstone wins over 11:00 edit
  const deletedLocal = trackChangesAndTombstones(
    local,
    deleteTask(local, local.tasks[0].id).data,
    "2026-12-08T12:00:00.000Z",
  );
  const mergedAfterDelete = mergeAppData(deletedLocal, remoteUpdated);
  assert.equal(mergedAfterDelete.tasks.length, 0);
});

test("validateServerPayload enforces daily limit, char limits, and originalDate reschedule rule", () => {
  let d = emptyData();
  for (let i = 0; i < 3; i++) {
    d = addTask(d, { title: `Task ${i}`, subject: "CS", priority: "medium", date: T }).data;
  }
  assert.equal(validateServerPayload(d).ok, true);

  // Exceeding daily limit (4 tasks on same day when limit = 3)
  const overLimit = {
    ...d,
    tasks: [
      ...d.tasks,
      { ...d.tasks[0], id: "extra-4", title: "Fourth task" },
    ],
  };
  const overRes = validateServerPayload(overLimit);
  assert.equal(overRes.ok, false);

  // Title > 80 chars
  const longTitle = {
    ...emptyData(),
    tasks: [{ ...d.tasks[0], title: "x".repeat(81) }],
  };
  assert.equal(validateServerPayload(longTitle).ok, false);

  // Corrupted move history where first move's `from` does not match originalDate
  const badMove = {
    ...emptyData(),
    tasks: [
      {
        ...d.tasks[0],
        originalDate: "2026-12-07",
        moves: [{ from: "2026-12-06", to: T, at: "2026-12-08T09:00:00.000Z" }],
      },
    ],
  };
  assert.equal(validateServerPayload(badMove).ok, false);
});
