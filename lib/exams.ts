import { fail, ok, Result, toggleTask, uid } from "./data";
import { daysBetween, isISODate } from "./date";
import { AppData, Exam, ExamColor, Topic, TopicStatus } from "./types";

const STATUS_ORDER: TopicStatus[] = ["not_started", "learning", "revised", "confident"];
const STATUS_WEIGHT: Record<TopicStatus, number> = {
  not_started: 0,
  learning: 0.4,
  revised: 0.8,
  confident: 1,
};

export interface TopicBump {
  examId: string;
  topicId: string;
  topicTitle: string;
  prevStatus: TopicStatus;
  nextStatus: TopicStatus;
}

export function nextTopicStatus(status: TopicStatus): TopicStatus {
  const idx = STATUS_ORDER.indexOf(status);
  return idx >= 0 && idx < STATUS_ORDER.length - 1 ? STATUS_ORDER[idx + 1] : status;
}

export function examReadiness(exam: Exam): {
  percent: number;
  doneCount: number;
  totalCount: number;
  label: string;
} {
  const totalCount = exam.topics.length;
  if (totalCount === 0) return { percent: 0, doneCount: 0, totalCount: 0, label: "Add topics to track readiness" };
  const score = exam.topics.reduce((acc, t) => acc + STATUS_WEIGHT[t.status], 0);
  const doneCount = exam.topics.filter((t) => t.status === "revised" || t.status === "confident").length;
  const percent = Math.round((score / totalCount) * 100);
  const label =
    percent >= 80
      ? "Feeling steady"
      : percent >= 45
        ? "Making progress"
        : percent > 0
          ? "Getting started"
          : "Ready when you are";
  return { percent, doneCount, totalCount, label };
}

export function upcomingExams(d: AppData, today: string) {
  return [...d.exams]
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""))
    .map((exam) => ({
      exam,
      daysLeft: daysBetween(today, exam.date),
      readiness: examReadiness(exam),
    }));
}

export function addExam(
  d: AppData,
  input: { subject: string; date: string; time?: string; color: ExamColor; weight: 1 | 2 | 3 },
): Result {
  const subject = input.subject.trim();
  if (!subject) return fail(d, "Please enter a subject name.");
  if (subject.length > 30) return fail(d, "Subject should be under 30 characters.");
  if (!isISODate(input.date)) return fail(d, "Please pick a valid exam date.");
  const exam: Exam = {
    id: uid(),
    subject,
    date: input.date,
    time: input.time && /^\d{2}:\d{2}$/.test(input.time) ? input.time : undefined,
    color: input.color,
    weight: input.weight,
    topics: [],
  };
  return ok({ ...d, exams: [...d.exams, exam] });
}

export function updateExam(
  d: AppData,
  id: string,
  patch: Partial<Pick<Exam, "subject" | "date" | "time" | "color" | "weight">>,
): Result {
  const existing = d.exams.find((e) => e.id === id);
  if (!existing) return fail(d, "That exam no longer exists.");
  const subject = patch.subject !== undefined ? patch.subject.trim() : existing.subject;
  if (!subject) return fail(d, "Please enter a subject name.");
  if (subject.length > 30) return fail(d, "Subject should be under 30 characters.");
  if (patch.date !== undefined && !isISODate(patch.date)) return fail(d, "Please pick a valid exam date.");
  return ok({
    ...d,
    exams: d.exams.map((e) => (e.id === id ? { ...e, ...patch, subject } : e)),
  });
}

export function deleteExam(d: AppData, id: string): Result {
  return ok({
    ...d,
    exams: d.exams.filter((e) => e.id !== id),
    tasks: d.tasks.map((t) => (t.examId === id ? { ...t, examId: undefined, topicId: undefined } : t)),
  });
}

export function addTopic(d: AppData, examId: string, title: string): Result {
  const trimmed = title.trim();
  if (!trimmed) return fail(d, "Please write a topic name.");
  if (trimmed.length > 80) return fail(d, "Keep topic names under 80 characters.");
  if (!d.exams.some((e) => e.id === examId)) return fail(d, "That exam no longer exists.");
  const topic: Topic = {
    id: uid(),
    examId,
    title: trimmed,
    status: "not_started",
  };
  return ok({
    ...d,
    exams: d.exams.map((e) => (e.id === examId ? { ...e, topics: [...e.topics, topic] } : e)),
  });
}

export function updateTopicStatus(
  d: AppData,
  examId: string,
  topicId: string,
  status: TopicStatus,
  confidence?: 1 | 2 | 3 | 4 | 5,
): Result {
  if (!d.exams.some((e) => e.id === examId)) return fail(d, "That exam no longer exists.");
  return ok({
    ...d,
    exams: d.exams.map((e) =>
      e.id === examId
        ? {
            ...e,
            topics: e.topics.map((t) =>
              t.id === topicId
                ? {
                    ...t,
                    status,
                    confidence: confidence ?? t.confidence,
                    lastStudiedAt: status !== "not_started" ? new Date().toISOString() : t.lastStudiedAt,
                  }
                : t,
            ),
          }
        : e,
    ),
  });
}

export function deleteTopic(d: AppData, examId: string, topicId: string): Result {
  return ok({
    ...d,
    exams: d.exams.map((e) =>
      e.id === examId ? { ...e, topics: e.topics.filter((t) => t.id !== topicId) } : e,
    ),
    tasks: d.tasks.map((t) => (t.topicId === topicId ? { ...t, topicId: undefined } : t)),
  });
}

/** Toggles a task and, when newly completed with a linked topic, bumps that topic's status by one step. */
export function completeTaskWithTopicBump(
  d: AppData,
  taskId: string,
): { data: AppData; bump?: TopicBump } {
  const task = d.tasks.find((t) => t.id === taskId);
  const toggled = toggleTask(d, taskId).data;
  if (!task || task.completed || !task.examId || !task.topicId) {
    return { data: toggled };
  }
  const exam = toggled.exams.find((e) => e.id === task.examId);
  const topic = exam?.topics.find((t) => t.id === task.topicId);
  if (!exam || !topic) return { data: toggled };
  const nextStatus = nextTopicStatus(topic.status);
  if (nextStatus === topic.status) return { data: toggled };

  const bumped = updateTopicStatus(toggled, exam.id, topic.id, nextStatus).data;
  return {
    data: bumped,
    bump: {
      examId: exam.id,
      topicId: topic.id,
      topicTitle: topic.title,
      prevStatus: topic.status,
      nextStatus,
    },
  };
}

export function undoTopicBump(d: AppData, bump: Pick<TopicBump, "examId" | "topicId" | "prevStatus">): Result {
  return updateTopicStatus(d, bump.examId, bump.topicId, bump.prevStatus);
}
