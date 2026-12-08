import test from "node:test";
import assert from "node:assert/strict";
import { addTask, emptyData } from "../lib/data";
import { addDays, daysBetween, fromISO, toISO } from "../lib/date";
import {
  addExam,
  addTopic,
  completeTaskWithTopicBump,
  deleteExam,
  deleteTopic,
  examReadiness,
  undoTopicBump,
  upcomingExams,
  updateTopicStatus,
} from "../lib/exams";

test("date helpers handle month/year rollovers and DST-safe day diffs", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2026-03-07", 2), "2026-03-09");
  // Spring-forward / fall-back calendar day difference stays exact
  assert.equal(daysBetween("2026-03-07", "2026-03-09"), 2);
  assert.equal(daysBetween("2026-11-01", "2026-11-02"), 1);
  assert.equal(toISO(fromISO("2026-12-08")), "2026-12-08");
});

test("exam and topic CRUD, readiness, and upcoming sorting", () => {
  let d = emptyData();
  d = addExam(d, { subject: "Physics", date: "2026-12-14", color: "mist", weight: 2 }).data;
  d = addExam(d, { subject: "Maths", date: "2026-12-10", time: "09:00", color: "peach", weight: 3 }).data;
  assert.equal(d.exams.length, 2);

  const maths = d.exams.find((e) => e.subject === "Maths")!;
  d = addTopic(d, maths.id, "Linear Algebra").data;
  d = addTopic(d, maths.id, "Calculus").data;
  const updatedMaths = d.exams.find((e) => e.id === maths.id)!;
  assert.equal(examReadiness(updatedMaths).percent, 0);

  d = updateTopicStatus(d, maths.id, updatedMaths.topics[0].id, "confident", 5).data;
  d = updateTopicStatus(d, maths.id, updatedMaths.topics[1].id, "learning", 2).data;
  const ready = examReadiness(d.exams.find((e) => e.id === maths.id)!);
  assert.equal(ready.percent, 70);
  assert.equal(ready.doneCount, 1);

  const up = upcomingExams(d, "2026-12-08");
  assert.equal(up[0].exam.subject, "Maths");
  assert.equal(up[0].daysLeft, 2);
  assert.equal(up[1].daysLeft, 6);

  d = deleteTopic(d, maths.id, updatedMaths.topics[1].id).data;
  assert.equal(d.exams.find((e) => e.id === maths.id)!.topics.length, 1);

  d = deleteExam(d, maths.id).data;
  assert.equal(d.exams.length, 1);
});

test("completing a linked task bumps topic status and supports undo", () => {
  let d = emptyData();
  d = addExam(d, { subject: "Maths", date: "2026-12-12", color: "peach", weight: 3 }).data;
  const examId = d.exams[0].id;
  d = addTopic(d, examId, "Matrices").data;
  const topicId = d.exams[0].topics[0].id;

  d = addTask(d, {
    title: "Practice Matrices",
    subject: "Maths",
    priority: "high",
    date: "2026-12-08",
    examId,
    topicId,
  }).data;
  const taskId = d.tasks[0].id;

  const res = completeTaskWithTopicBump(d, taskId);
  assert.ok(res.bump);
  assert.equal(res.bump?.prevStatus, "not_started");
  assert.equal(res.bump?.nextStatus, "learning");
  assert.equal(res.data.exams[0].topics[0].status, "learning");

  const undone = undoTopicBump(res.data, res.bump!).data;
  assert.equal(undone.exams[0].topics[0].status, "not_started");
});
