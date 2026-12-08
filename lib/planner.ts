import { addTask, dailyLimitOf, ok, Result, rescheduleTask, tasksOn, unfinishedBefore } from "./data";
import { addDays, daysBetween, formatShort } from "./date";
import { AppData, PriorityLevel, Task } from "./types";

export interface PrioritySuggestion {
  id: string;
  key: string;
  title: string;
  subject: string;
  priority: PriorityLevel;
  date: string;
  examId?: string;
  topicId?: string;
  existingTaskId?: string;
  reason: string;
  source: "suggested" | "spaced_revision";
}

export interface RebalanceMove {
  taskId: string;
  title: string;
  subject: string;
  from: string;
  to: string;
}

export interface RebalancePlan {
  moves: RebalanceMove[];
  unplacedCount: number;
}

export function dismissSuggestion(d: AppData, key: string): Result {
  if (d.dismissedSuggestions.includes(key)) return ok(d);
  return ok({ ...d, dismissedSuggestions: [...d.dismissedSuggestions, key].slice(-200) });
}

/**
 * Deterministically proposes today's priorities based on exam proximity, exam weight,
 * weak/untouched topics, and pending catch-up tasks. Never mutates data.
 */
export function suggestPriorities(d: AppData, today: string): PrioritySuggestion[] {
  const limit = dailyLimitOf(d);
  const todayTasks = tasksOn(d, today);
  const slots = Math.max(0, limit - todayTasks.length);
  if (slots === 0) return [];

  const dismissed = new Set(d.dismissedSuggestions);
  const scheduledTopicIds = new Set(todayTasks.map((t) => t.topicId).filter(Boolean));

  interface ScoredCandidate {
    score: number;
    suggestion: PrioritySuggestion;
  }
  const candidates: ScoredCandidate[] = [];

  // 1. Exam-driven topic suggestions
  const upcoming = [...d.exams]
    .filter((e) => daysBetween(today, e.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const exam of upcoming) {
    const daysLeft = daysBetween(today, exam.date);
    const notStartedCount = exam.topics.filter((t) => t.status === "not_started").length;
    const weakTopics = exam.topics.filter(
      (t) =>
        !scheduledTopicIds.has(t.id) &&
        !dismissed.has(`${today}:${t.id}`) &&
        (t.status === "not_started" || t.status === "learning" || (t.status === "revised" && (t.confidence ?? 3) <= 2)),
    );

    for (const topic of weakTopics) {
      const proximityScore = 100 / (daysLeft + 1);
      const weightScore = exam.weight * 15;
      const statusScore = topic.status === "not_started" ? 30 : topic.status === "learning" ? 20 : 10;
      const score = proximityScore + weightScore + statusScore;

      const dayPhrase = daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`;
      const reason =
        notStartedCount > 0
          ? `${exam.subject} is ${dayPhrase} and ${notStartedCount} ${notStartedCount === 1 ? "topic isn't" : "topics aren't"} started.`
          : `${exam.subject} is ${dayPhrase} — strengthen ${topic.title}.`;

      candidates.push({
        score,
        suggestion: {
          id: `sug-${exam.id}-${topic.id}`,
          key: `${today}:${topic.id}`,
          title: `${topic.status === "not_started" ? "Start" : "Revise"} ${topic.title}`,
          subject: exam.subject,
          priority: daysLeft <= 3 || exam.weight === 3 ? "high" : "medium",
          date: today,
          examId: exam.id,
          topicId: topic.id,
          reason,
          source: "suggested",
        },
      });
    }
  }

  // 2. Pending catch-up items
  const behind = unfinishedBefore(d, today);
  for (const task of behind) {
    const key = `${today}:catchup:${task.id}`;
    if (dismissed.has(key)) continue;
    const daysOld = Math.max(1, daysBetween(task.date, today));
    candidates.push({
      score: 40 + daysOld * 5 + (task.priority === "high" ? 20 : task.priority === "medium" ? 10 : 0),
      suggestion: {
        id: `catchup-${task.id}`,
        key,
        title: task.title,
        subject: task.subject,
        priority: task.priority,
        date: today,
        examId: task.examId,
        topicId: task.topicId,
        existingTaskId: task.id,
        reason: `Waiting from ${formatShort(task.date)} — bring it into today gently.`,
        source: "suggested",
      },
    });
  }

  candidates.sort(
    (a, b) =>
      b.score - a.score ||
      a.suggestion.subject.localeCompare(b.suggestion.subject) ||
      a.suggestion.title.localeCompare(b.suggestion.title),
  );

  // Pick at most one per subject first for calm variety, then fill remaining slots
  const picked: PrioritySuggestion[] = [];
  const usedSubjects = new Set<string>();
  for (const c of candidates) {
    if (picked.length >= slots) break;
    if (!usedSubjects.has(c.suggestion.subject) || candidates.length <= slots) {
      picked.push(c.suggestion);
      usedSubjects.add(c.suggestion.subject);
    }
  }
  for (const c of candidates) {
    if (picked.length >= slots) break;
    if (!picked.some((p) => p.id === c.suggestion.id)) {
      picked.push(c.suggestion);
    }
  }
  return picked;
}

/**
 * Proposes spaced revision reminders (+1, +3, +7 days) for topics marked "learning" or "revised",
 * never scheduling after the exam date and respecting each day's priority limit.
 */
export function spacedRevisionSuggestions(
  d: AppData,
  examId: string,
  topicId: string,
  today: string,
): PrioritySuggestion[] {
  const exam = d.exams.find((e) => e.id === examId);
  const topic = exam?.topics.find((t) => t.id === topicId);
  if (!exam || !topic) return [];

  const limit = dailyLimitOf(d);
  const offsets = [1, 3, 7];
  const out: PrioritySuggestion[] = [];

  for (const offset of offsets) {
    const targetDate = addDays(today, offset);
    if (targetDate > exam.date) continue;
    const dayTasks = tasksOn(d, targetDate);
    if (dayTasks.length >= limit) continue;
    if (dayTasks.some((t) => t.topicId === topic.id)) continue;

    out.push({
      id: `sr-${topic.id}-${offset}`,
      key: `sr:${targetDate}:${topic.id}`,
      title: `Quick review: ${topic.title}`,
      subject: exam.subject,
      priority: offset === 1 ? "medium" : "low",
      date: targetDate,
      examId: exam.id,
      topicId: topic.id,
      reason: `Spaced review (+${offset}d) before ${exam.subject} on ${formatShort(exam.date)}.`,
      source: "spaced_revision",
    });
  }
  return out;
}

/**
 * Proposes spreading unfinished tasks from earlier days across the next 7 days (today..today+6)
 * wherever daily capacity allows. Never mutates tasks without user confirmation.
 */
export function rebalanceWeek(d: AppData, today: string): RebalancePlan {
  const behind = unfinishedBefore(d, today);
  if (behind.length === 0) return { moves: [], unplacedCount: 0 };

  const limit = dailyLimitOf(d);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const counts: Record<string, number> = {};
  for (const day of days) counts[day] = tasksOn(d, day).length;

  const moves: RebalanceMove[] = [];
  let unplacedCount = 0;

  for (const task of behind) {
    const target = days.find((day) => counts[day] < limit);
    if (!target) {
      unplacedCount++;
      continue;
    }
    counts[target]++;
    moves.push({
      taskId: task.id,
      title: task.title,
      subject: task.subject,
      from: task.date,
      to: target,
    });
  }

  return { moves, unplacedCount };
}

export function applyRebalance(d: AppData, moves: RebalanceMove[]): AppData {
  let next = d;
  for (const m of moves) {
    const res = rescheduleTask(next, m.taskId, m.to);
    if (!res.error) next = res.data;
  }
  return next;
}

export function acceptSuggestion(d: AppData, s: PrioritySuggestion): Result {
  if (s.existingTaskId) {
    return rescheduleTask(d, s.existingTaskId, s.date);
  }
  return addTask(d, {
    title: s.title,
    subject: s.subject,
    priority: s.priority,
    date: s.date,
    examId: s.examId,
    topicId: s.topicId,
    source: s.source,
  });
}

export function hasTaskForTopicOn(tasks: Task[], topicId: string, date: string): boolean {
  return tasks.some((t) => t.topicId === topicId && t.date === date);
}
