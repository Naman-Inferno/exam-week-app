import { z } from "zod";
import { dailyLimitOf } from "../data";
import { isISODate } from "../date";
import { sanitize } from "../storage";
import { AppData, DailyCheckIn, Exam, FocusSession, RoutineDay, Task, Tombstones, Topic } from "../types";

const isoDateSchema = z.string().refine(isISODate, "Invalid calendar date");

export const appDataSchema = z.object({
  version: z.literal(3),
  tasks: z.array(
    z.object({
      id: z.string().min(1).max(128),
      title: z.string().trim().min(1).max(80),
      subject: z.string().max(30),
      examId: z.string().max(128).optional(),
      topicId: z.string().max(128).optional(),
      priority: z.enum(["high", "medium", "low"]),
      date: isoDateSchema,
      originalDate: isoDateSchema,
      completed: z.boolean(),
      createdAt: z.string().min(1),
      updatedAt: z.string().optional(),
      moves: z.array(
        z.object({
          from: isoDateSchema,
          to: isoDateSchema,
          at: z.string().min(1),
        }),
      ),
      source: z.enum(["manual", "suggested", "spaced_revision"]).optional(),
    }),
  ),
  routines: z.record(isoDateSchema, z.record(z.string(), z.unknown())),
  exams: z.array(
    z.object({
      id: z.string().min(1).max(128),
      subject: z.string().trim().min(1).max(30),
      date: isoDateSchema,
      time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      color: z.enum(["sage", "peach", "mist", "butter", "lilac"]),
      weight: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      updatedAt: z.string().optional(),
      topics: z.array(
        z.object({
          id: z.string().min(1).max(128),
          examId: z.string().min(1).max(128),
          title: z.string().trim().min(1).max(80),
          status: z.enum(["not_started", "learning", "revised", "confident"]),
          confidence: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
          lastStudiedAt: z.string().optional(),
          nextReviewDate: isoDateSchema.optional(),
          updatedAt: z.string().optional(),
        }),
      ),
    }),
  ),
  focusSessions: z.array(z.record(z.string(), z.unknown())),
  checkIns: z.record(isoDateSchema, z.record(z.string(), z.unknown())),
  settings: z.record(z.string(), z.unknown()),
  dismissedSuggestions: z.array(z.string()).max(200),
  tombstones: z
    .object({
      tasks: z.record(z.string(), z.string()),
      exams: z.record(z.string(), z.string()),
      topics: z.record(z.string(), z.string()),
      focusSessions: z.record(z.string(), z.string()),
    })
    .optional(),
});

/**
 * Re-validates a full AppData payload on the server using Zod + the same pure rules from lib/data.ts:
 * - 80/30 char limits
 * - per-day priority limit (dailyLimitOf)
 * - reschedule rules (originalDate preserved; if moves exist, first move's `from` matches originalDate)
 */
export function validateServerPayload(raw: unknown): { ok: true; data: AppData } | { ok: false; error: string } {
  const parsed = appDataSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid planner data payload." };
  }

  const clean = sanitize(raw);
  const limit = dailyLimitOf(clean);
  const countsByDay = new Map<string, number>();

  for (const task of clean.tasks) {
    if (!task.title.trim() || task.title.trim().length > 80) {
      return { ok: false, error: "Task title must be between 1 and 80 characters." };
    }
    if (task.subject.trim().length > 30) {
      return { ok: false, error: "Subject must be 30 characters or fewer." };
    }
    if (task.moves.length > 0 && task.moves[0].from !== task.originalDate) {
      return { ok: false, error: "Task reschedule history must preserve originalDate." };
    }
    const nextCount = (countsByDay.get(task.date) ?? 0) + 1;
    if (nextCount > limit) {
      return { ok: false, error: `Day ${task.date} exceeds the daily limit of ${limit} priorities.` };
    }
    countsByDay.set(task.date, nextCount);
  }

  return { ok: true, data: clean };
}

function emptyTombstones(): Tombstones {
  return { tasks: {}, exams: {}, topics: {}, focusSessions: {} };
}

/** Stamps updatedAt on changed items and records soft-delete tombstones for removed items. */
export function trackChangesAndTombstones(prev: AppData, next: AppData, nowIso = new Date().toISOString()): AppData {
  const tombstones: Tombstones = {
    tasks: { ...(prev.tombstones?.tasks ?? {}), ...(next.tombstones?.tasks ?? {}) },
    exams: { ...(prev.tombstones?.exams ?? {}), ...(next.tombstones?.exams ?? {}) },
    topics: { ...(prev.tombstones?.topics ?? {}), ...(next.tombstones?.topics ?? {}) },
    focusSessions: { ...(prev.tombstones?.focusSessions ?? {}), ...(next.tombstones?.focusSessions ?? {}) },
  };

  const nextTaskIds = new Set(next.tasks.map((t) => t.id));
  for (const old of prev.tasks) {
    if (!nextTaskIds.has(old.id)) tombstones.tasks[old.id] = nowIso;
  }

  const nextExamIds = new Set(next.exams.map((e) => e.id));
  const nextTopicIds = new Set(next.exams.flatMap((e) => e.topics.map((t) => t.id)));
  for (const oldExam of prev.exams) {
    if (!nextExamIds.has(oldExam.id)) tombstones.exams[oldExam.id] = nowIso;
    for (const oldTopic of oldExam.topics) {
      if (!nextTopicIds.has(oldTopic.id)) tombstones.topics[oldTopic.id] = nowIso;
    }
  }

  const nextSessionIds = new Set(next.focusSessions.map((s) => s.id));
  for (const old of prev.focusSessions) {
    if (!nextSessionIds.has(old.id)) tombstones.focusSessions[old.id] = nowIso;
  }

  const prevTaskMap = new Map(prev.tasks.map((t) => [t.id, t]));
  const tasks = next.tasks.map((t) => {
    delete tombstones.tasks[t.id];
    const old = prevTaskMap.get(t.id);
    if (!old || JSON.stringify(old) !== JSON.stringify(t)) {
      return { ...t, updatedAt: nowIso };
    }
    return t;
  });

  const prevExamMap = new Map(prev.exams.map((e) => [e.id, e]));
  const exams = next.exams.map((e) => {
    delete tombstones.exams[e.id];
    const oldExam = prevExamMap.get(e.id);
    const oldTopicMap = new Map((oldExam?.topics ?? []).map((tp) => [tp.id, tp]));
    const topics = e.topics.map((tp) => {
      delete tombstones.topics[tp.id];
      const oldTp = oldTopicMap.get(tp.id);
      if (!oldTp || JSON.stringify(oldTp) !== JSON.stringify(tp)) {
        return { ...tp, updatedAt: nowIso };
      }
      return tp;
    });
    if (!oldExam || JSON.stringify({ ...oldExam, topics: [] }) !== JSON.stringify({ ...e, topics: [] })) {
      return { ...e, topics, updatedAt: nowIso };
    }
    return { ...e, topics };
  });

  const prevSessionMap = new Map(prev.focusSessions.map((s) => [s.id, s]));
  const focusSessions = next.focusSessions.map((s) => {
    delete tombstones.focusSessions[s.id];
    const old = prevSessionMap.get(s.id);
    if (!old || JSON.stringify(old) !== JSON.stringify(s)) {
      return { ...s, updatedAt: nowIso };
    }
    return s;
  });

  const routines: Record<string, RoutineDay> = {};
  for (const [date, day] of Object.entries(next.routines)) {
    const old = prev.routines[date];
    routines[date] = !old || JSON.stringify(old) !== JSON.stringify(day) ? { ...day, updatedAt: nowIso } : day;
  }

  const checkIns: Record<string, DailyCheckIn> = {};
  for (const [date, ci] of Object.entries(next.checkIns)) {
    const old = prev.checkIns[date];
    checkIns[date] = !old || JSON.stringify(old) !== JSON.stringify(ci) ? { ...ci, updatedAt: nowIso } : ci;
  }

  return {
    ...next,
    tasks,
    exams,
    focusSessions,
    routines,
    checkIns,
    tombstones,
  };
}

function pickNewer<T extends { updatedAt?: string }>(a: T | undefined, b: T | undefined, fallbackA?: string, fallbackB?: string): T | undefined {
  if (!a) return b;
  if (!b) return a;
  const ta = a.updatedAt ?? fallbackA ?? "";
  const tb = b.updatedAt ?? fallbackB ?? "";
  return tb >= ta ? b : a;
}

function mergeTombstoneMaps(a: Record<string, string> = {}, b: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = { ...a };
  for (const [id, ts] of Object.entries(b)) {
    if (!out[id] || ts > out[id]) out[id] = ts;
  }
  return out;
}

/**
 * Per-record last-write-wins merge using `updatedAt` and `tombstones` (`deletedAt`).
 */
export function mergeAppData(local: AppData, remote: AppData): AppData {
  const tombstones: Tombstones = {
    tasks: mergeTombstoneMaps(local.tombstones?.tasks, remote.tombstones?.tasks),
    exams: mergeTombstoneMaps(local.tombstones?.exams, remote.tombstones?.exams),
    topics: mergeTombstoneMaps(local.tombstones?.topics, remote.tombstones?.topics),
    focusSessions: mergeTombstoneMaps(local.tombstones?.focusSessions, remote.tombstones?.focusSessions),
  };

  // Merge tasks
  const taskMap = new Map<string, Task>();
  for (const t of local.tasks) taskMap.set(t.id, t);
  for (const t of remote.tasks) {
    const existing = taskMap.get(t.id);
    const winner = pickNewer(existing, t, existing?.createdAt, t.createdAt);
    if (winner) taskMap.set(t.id, winner);
  }
  const tasks = Array.from(taskMap.values()).filter((t) => {
    const delAt = tombstones.tasks[t.id];
    if (!delAt) return true;
    const itemAt = t.updatedAt ?? t.createdAt ?? "";
    return itemAt > delAt;
  });

  // Merge exams & topics
  const examMap = new Map<string, Exam>();
  for (const e of local.exams) examMap.set(e.id, e);
  for (const e of remote.exams) {
    const existing = examMap.get(e.id);
    if (!existing) {
      examMap.set(e.id, e);
    } else {
      const winner = pickNewer(existing, e)!;
      const topicMap = new Map<string, Topic>();
      for (const tp of existing.topics) topicMap.set(tp.id, tp);
      for (const tp of e.topics) {
        const oldTp = topicMap.get(tp.id);
        const tpWinner = pickNewer(oldTp, tp);
        if (tpWinner) topicMap.set(tp.id, tpWinner);
      }
      const mergedTopics = Array.from(topicMap.values()).filter((tp) => {
        const delAt = tombstones.topics[tp.id];
        return !delAt || (tp.updatedAt ?? "") > delAt;
      });
      examMap.set(e.id, { ...winner, topics: mergedTopics });
    }
  }
  const exams = Array.from(examMap.values()).filter((e) => {
    const delAt = tombstones.exams[e.id];
    return !delAt || (e.updatedAt ?? "") > delAt;
  });

  // Merge routines
  const routines: Record<string, RoutineDay> = { ...local.routines };
  for (const [date, day] of Object.entries(remote.routines)) {
    const winner = pickNewer(routines[date], day);
    if (winner) routines[date] = winner;
  }

  // Merge focus sessions
  const sessionMap = new Map<string, FocusSession>();
  for (const s of local.focusSessions) sessionMap.set(s.id, s);
  for (const s of remote.focusSessions) {
    const existing = sessionMap.get(s.id);
    const winner = pickNewer(existing, s, existing?.endedAt, s.endedAt);
    if (winner) sessionMap.set(s.id, winner);
  }
  const focusSessions = Array.from(sessionMap.values()).filter((s) => {
    const delAt = tombstones.focusSessions[s.id];
    return !delAt || (s.updatedAt ?? s.endedAt ?? "") > delAt;
  });

  // Merge check-ins
  const checkIns: Record<string, DailyCheckIn> = { ...local.checkIns };
  for (const [date, ci] of Object.entries(remote.checkIns)) {
    const winner = pickNewer(checkIns[date], ci);
    if (winner) checkIns[date] = winner;
  }

  const dismissedSuggestions = Array.from(
    new Set([...(local.dismissedSuggestions ?? []), ...(remote.dismissedSuggestions ?? [])]),
  ).slice(0, 200);

  return {
    version: 3,
    tasks,
    routines,
    exams,
    focusSessions,
    checkIns,
    settings: remote.settings ?? local.settings,
    dismissedSuggestions,
    tombstones: tombstones ?? emptyTombstones(),
  };
}

export function hasMeaningfulData(d: AppData): boolean {
  return (
    d.tasks.length > 0 ||
    d.exams.length > 0 ||
    d.focusSessions.length > 0 ||
    Object.keys(d.routines).length > 0 ||
    Object.keys(d.checkIns).length > 0
  );
}
