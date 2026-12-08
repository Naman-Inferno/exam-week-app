import test from "node:test";
import assert from "node:assert/strict";
import { addTask, emptyData } from "../lib/data";
import { addExam, addTopic, updateTopicStatus } from "../lib/exams";
import {
  acceptSuggestion,
  applyRebalance,
  dismissSuggestion,
  rebalanceWeek,
  spacedRevisionSuggestions,
  suggestPriorities,
} from "../lib/planner";

const T = "2026-12-08";

test("suggestPriorities ranks closer exams and untouched topics with reasons", () => {
  let d = emptyData();
  d = addExam(d, { subject: "Biology", date: "2026-12-16", color: "sage", weight: 1 }).data;
  d = addExam(d, { subject: "Maths", date: "2026-12-10", color: "peach", weight: 3 }).data;
  const maths = d.exams.find((e) => e.subject === "Maths")!;
  const bio = d.exams.find((e) => e.subject === "Biology")!;
  d = addTopic(d, maths.id, "Calculus").data;
  d = addTopic(d, bio.id, "Genetics").data;

  const suggestions = suggestPriorities(d, T);
  assert.equal(suggestions.length, 2);
  assert.equal(suggestions[0].subject, "Maths");
  assert.ok(suggestions[0].reason.includes("Maths"));

  // Accepting adds the task to today
  d = acceptSuggestion(d, suggestions[0]).data;
  assert.equal(d.tasks.length, 1);

  // Dismissing hides the second suggestion
  d = dismissSuggestion(d, suggestions[1].key).data;
  assert.equal(suggestPriorities(d, T).length, 0);
});

test("spacedRevisionSuggestions schedules +1/+3/+7 within exam date and daily limit", () => {
  let d = emptyData();
  d = addExam(d, { subject: "Physics", date: "2026-12-12", color: "mist", weight: 2 }).data;
  const examId = d.exams[0].id;
  d = addTopic(d, examId, "Optics").data;
  const topicId = d.exams[0].topics[0].id;
  d = updateTopicStatus(d, examId, topicId, "learning").data;

  // Exam is +4 days away, so +7 is excluded; +1 and +3 remain
  const sr = spacedRevisionSuggestions(d, examId, topicId, T);
  assert.deepEqual(
    sr.map((s) => s.date),
    ["2026-12-09", "2026-12-11"],
  );
});

test("rebalanceWeek spreads overdue tasks across days with room", () => {
  let d = emptyData();
  for (let i = 0; i < 4; i++) {
    d = addTask(d, { title: `Old ${i}`, subject: "Maths", priority: "medium", date: "2026-12-06" }).data;
  }
  // Note: dailyLimit is 3, so 3 tasks on 2026-12-06; let's add 1 more on 2026-12-07
  d = addTask(d, { title: "Old 4", subject: "Maths", priority: "high", date: "2026-12-07" }).data;

  const plan = rebalanceWeek(d, T);
  assert.equal(plan.moves.length, 4);
  assert.equal(plan.unplacedCount, 0);
  // First 3 go to today (2026-12-08), 4th goes to tomorrow (2026-12-09)
  assert.equal(plan.moves.filter((m) => m.to === T).length, 3);
  assert.equal(plan.moves.filter((m) => m.to === "2026-12-09").length, 1);

  const applied = applyRebalance(d, plan.moves);
  assert.equal(applied.tasks.filter((t) => t.date < T).length, 0);
});
