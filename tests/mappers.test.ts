import assert from "node:assert/strict";
import test from "node:test";
import {
  checkInToRow,
  examToRow,
  focusSessionToRow,
  moveToRow,
  routineToRow,
  rowToCheckIn,
  rowToExam,
  rowToFocusSession,
  rowToMove,
  rowToRoutine,
  rowToTask,
  rowToTopic,
  taskToRow,
  topicToRow,
} from "../lib/db/mappers";
import { DailyCheckIn, Exam, FocusSession, RoutineDay, Task, Topic } from "../lib/types";

const UID = "user-123";

test("task and move mappers round-trip accurately", () => {
  const task: Task = {
    id: "t1",
    title: "Solve past paper",
    subject: "Physics",
    examId: "e1",
    topicId: "tp1",
    priority: "high",
    date: "2026-12-09",
    originalDate: "2026-12-08",
    completed: false,
    createdAt: "2026-12-08T10:00:00.000Z",
    updatedAt: "2026-12-08T12:00:00.000Z",
    moves: [{ from: "2026-12-08", to: "2026-12-09", at: "2026-12-08T12:00:00.000Z" }],
    source: "manual",
  };

  const tRow = taskToRow(task, UID);
  assert.equal(tRow.planned_date, "2026-12-09");
  assert.equal(tRow.original_date, "2026-12-08");
  const mRow = moveToRow(task.id, task.moves[0], UID);
  const restored = rowToTask(tRow, [rowToMove(mRow)]);
  assert.deepEqual(restored, task);
});

test("exam and topic mappers round-trip accurately", () => {
  const topic: Topic = {
    id: "tp1",
    examId: "e1",
    title: "Thermodynamics",
    status: "revised",
    confidence: 4,
    lastStudiedAt: "2026-12-08T09:00:00.000Z",
    nextReviewDate: "2026-12-11",
    updatedAt: "2026-12-08T09:00:00.000Z",
  };
  const exam: Exam = {
    id: "e1",
    subject: "Physics",
    date: "2026-12-14",
    time: "09:30",
    color: "mist",
    weight: 3,
    topics: [topic],
    updatedAt: "2026-12-08T09:00:00.000Z",
  };

  const restoredTopic = rowToTopic(topicToRow(topic, UID));
  assert.deepEqual(restoredTopic, topic);
  const restoredExam = rowToExam(examToRow(exam, UID), [restoredTopic]);
  assert.deepEqual(restoredExam, exam);
});

test("routine, focusSession, and checkIn mappers round-trip accurately", () => {
  const routine: RoutineDay = {
    water: true,
    meals: true,
    breaks: false,
    sleep: true,
    waterGlasses: 7,
    mealsDetail: { breakfast: true, lunch: true, dinner: false },
    sleepHours: 7.5,
    bedtime: "23:15",
    updatedAt: "2026-12-08T22:00:00.000Z",
  };
  assert.deepEqual(rowToRoutine(routineToRow("2026-12-08", routine, UID)), routine);

  const session: FocusSession = {
    id: "fs1",
    taskId: "t1",
    examId: "e1",
    subject: "Physics",
    startedAt: "2026-12-08T14:00:00.000Z",
    endedAt: "2026-12-08T14:25:00.000Z",
    durationMinutes: 25,
    updatedAt: "2026-12-08T14:25:00.000Z",
  };
  assert.deepEqual(rowToFocusSession(focusSessionToRow(session, UID)), session);

  const checkIn: DailyCheckIn = {
    date: "2026-12-08",
    energy: 4,
    mood: 4,
    stress: 2,
    note: "Steady pace today",
    updatedAt: "2026-12-08T21:00:00.000Z",
  };
  assert.deepEqual(rowToCheckIn(checkInToRow(checkIn, UID)), checkIn);
});
