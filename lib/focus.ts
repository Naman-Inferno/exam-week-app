import { ok, Result, rescheduleTask, tasksOn, uid } from "./data";
import { addDays } from "./date";
import { AppData, DailyCheckIn, FocusSession } from "./types";

/** Computes remaining seconds from wall-clock timestamps so backgrounded tabs stay accurate. */
export function computeRemainingSeconds(
  startedAtMs: number,
  pausedElapsedMs: number,
  durationMinutes: number,
  nowMs: number,
): number {
  const totalMs = Math.max(1, durationMinutes) * 60_000;
  const elapsedMs = Math.max(0, nowMs - startedAtMs) + Math.max(0, pausedElapsedMs);
  return Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
}

export function logFocusSession(
  d: AppData,
  input: {
    taskId?: string;
    examId?: string;
    subject: string;
    startedAt: string;
    endedAt: string;
    durationMinutes: number;
  },
): Result {
  const mins = Math.min(480, Math.max(1, Math.round(input.durationMinutes)));
  const session: FocusSession = {
    id: uid(),
    taskId: input.taskId,
    examId: input.examId,
    subject: input.subject.trim().slice(0, 30) || "General",
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationMinutes: mins,
  };
  return ok({ ...d, focusSessions: [...d.focusSessions, session] });
}

export function saveCheckIn(d: AppData, checkIn: DailyCheckIn): Result {
  return ok({
    ...d,
    checkIns: {
      ...d.checkIns,
      [checkIn.date]: {
        ...checkIn,
        note: checkIn.note?.trim().slice(0, 160) || undefined,
      },
    },
  });
}

/** Moves all incomplete tasks on `today` (except `keepTaskId`) to tomorrow, respecting tomorrow's limit. */
export function moveRemainingTasksToTomorrow(
  d: AppData,
  today: string,
  keepTaskId?: string,
): { data: AppData; movedCount: number; skippedCount: number } {
  const tomorrow = addDays(today, 1);
  const candidates = tasksOn(d, today).filter((t) => !t.completed && t.id !== keepTaskId);
  let next = d;
  let movedCount = 0;
  let skippedCount = 0;

  for (const t of candidates) {
    const res = rescheduleTask(next, t.id, tomorrow);
    if (res.error) {
      skippedCount++;
    } else {
      next = res.data;
      movedCount++;
    }
  }
  return { data: next, movedCount, skippedCount };
}

export function studyMinutesOn(d: AppData, date: string): number {
  return d.focusSessions
    .filter((s) => s.startedAt.slice(0, 10) === date)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}
