import { addDays } from "./date";
import {
  AppData,
  DEFAULT_DAILY_LIMIT,
  DEFAULT_SETTINGS,
  MAX_DAILY_LIMIT,
  MIN_DAILY_LIMIT,
  PriorityLevel,
  RoutineDay,
  RoutineKey,
  ROUTINE_KEYS,
  Task,
  TaskSource,
  UserSettings,
} from "./types";

export type Result = { data: AppData; error?: string };
export const fail = (data: AppData, error: string): Result => ({ data, error });
export const ok = (data: AppData): Result => ({ data });

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const emptyRoutine = (): RoutineDay => ({ water: false, meals: false, breaks: false, sleep: false });

export const emptyData = (): AppData => ({
  version: 2,
  tasks: [],
  routines: {},
  exams: [],
  focusSessions: [],
  checkIns: {},
  settings: { ...DEFAULT_SETTINGS },
  dismissedSuggestions: [],
});

const RANK: Record<PriorityLevel, number> = { high: 0, medium: 1, low: 2 };

export const dailyLimitOf = (d: AppData): number => {
  const lim = d.settings?.dailyLimit ?? DEFAULT_DAILY_LIMIT;
  return Math.min(MAX_DAILY_LIMIT, Math.max(MIN_DAILY_LIMIT, Math.round(lim)));
};

const fullDayMessage = (limit: number) =>
  `That day already has ${limit} priorities. A short list is a realistic list, so try another day.`;

/* ---------- selectors ---------- */
export const tasksOn = (d: AppData, date: string) =>
  d.tasks
    .filter((t) => t.date === date)
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.createdAt.localeCompare(b.createdAt));

export const unfinishedBefore = (d: AppData, today: string) =>
  d.tasks
    .filter((t) => !t.completed && t.date < today)
    .sort((a, b) => a.date.localeCompare(b.date) || RANK[a.priority] - RANK[b.priority]);

export const routineOn = (d: AppData, date: string): RoutineDay => d.routines[date] ?? emptyRoutine();
export const routineCount = (r: RoutineDay) => ROUTINE_KEYS.filter((k) => r[k]).length;

export function summary(d: AppData, date: string) {
  const tasks = tasksOn(d, date);
  const tasksDone = tasks.filter((t) => t.completed).length;
  const routineDone = routineCount(routineOn(d, date));
  const total = tasks.length + ROUTINE_KEYS.length;
  return {
    tasksDone,
    tasksTotal: tasks.length,
    routineDone,
    routineTotal: ROUTINE_KEYS.length,
    percent: total === 0 ? 0 : Math.round(((tasksDone + routineDone) / total) * 100),
  };
}

/* ---------- mutations (pure) ---------- */
function validateText(title: string, subject: string) {
  if (!title.trim()) return "Please write a task first.";
  if (title.trim().length > 80) return "Keep the task under 80 characters so it stays easy to scan.";
  if (subject.trim().length > 30) return "Subject should be under 30 characters.";
  return undefined;
}

export function addTask(
  d: AppData,
  i: {
    title: string;
    subject: string;
    priority: PriorityLevel;
    date: string;
    examId?: string;
    topicId?: string;
    source?: TaskSource;
  },
): Result {
  const err = validateText(i.title, i.subject);
  if (err) return fail(d, err);
  const limit = dailyLimitOf(d);
  if (tasksOn(d, i.date).length >= limit) return fail(d, fullDayMessage(limit));
  const task: Task = {
    id: uid(),
    title: i.title.trim(),
    subject: i.subject.trim(),
    examId: i.examId,
    topicId: i.topicId,
    priority: i.priority,
    date: i.date,
    originalDate: i.date,
    completed: false,
    createdAt: new Date().toISOString(),
    moves: [],
    source: i.source ?? "manual",
  };
  return ok({ ...d, tasks: [...d.tasks, task] });
}

export function updateTask(
  d: AppData,
  id: string,
  p: { title: string; subject: string; priority: PriorityLevel; examId?: string; topicId?: string },
): Result {
  const err = validateText(p.title, p.subject);
  if (err) return fail(d, err);
  if (!d.tasks.some((t) => t.id === id)) return fail(d, "That task no longer exists.");
  return ok({
    ...d,
    tasks: d.tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            title: p.title.trim(),
            subject: p.subject.trim(),
            priority: p.priority,
            examId: p.examId,
            topicId: p.topicId,
          }
        : t,
    ),
  });
}

export const deleteTask = (d: AppData, id: string): Result => ok({ ...d, tasks: d.tasks.filter((t) => t.id !== id) });

export const toggleTask = (d: AppData, id: string): Result =>
  ok({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)) });

export function toggleRoutine(d: AppData, date: string, key: RoutineKey): Result {
  const cur = routineOn(d, date);
  return ok({ ...d, routines: { ...d.routines, [date]: { ...cur, [key]: !cur[key] } } });
}

export function updateRoutineDay(d: AppData, date: string, patch: Partial<RoutineDay>): Result {
  const cur = routineOn(d, date);
  return ok({ ...d, routines: { ...d.routines, [date]: { ...cur, ...patch } } });
}

/** Moves a task to another day. Title, priority and originalDate are kept; the move is logged. */
export function rescheduleTask(d: AppData, id: string, to: string): Result {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return fail(d, "That task no longer exists.");
  if (t.completed) return fail(d, "This task is already done, so there is nothing to move.");
  if (t.date === to) return fail(d, "The task is already planned for that day.");
  const limit = dailyLimitOf(d);
  if (tasksOn(d, to).length >= limit) return fail(d, fullDayMessage(limit));
  const moved: Task = { ...t, date: to, moves: [...t.moves, { from: t.date, to, at: new Date().toISOString() }] };
  return ok({ ...d, tasks: d.tasks.map((x) => (x.id === id ? moved : x)) });
}

export function updateSettings(d: AppData, patch: Partial<UserSettings>): Result {
  const nextLimit =
    patch.dailyLimit !== undefined
      ? Math.min(MAX_DAILY_LIMIT, Math.max(MIN_DAILY_LIMIT, Math.round(patch.dailyLimit)))
      : d.settings.dailyLimit;
  return ok({
    ...d,
    settings: {
      ...d.settings,
      ...patch,
      dailyLimit: nextLimit,
    },
  });
}

/** Demo data so exams, catch-up, routine, and insights can be explored immediately. */
export function demoData(today: string): AppData {
  const mathsId = uid();
  const physicsId = uid();
  const chemId = uid();

  const mk = (
    title: string,
    subject: string,
    priority: PriorityLevel,
    offset: number,
    completed: boolean,
    examId?: string,
    topicId?: string,
  ): Task => {
    const date = addDays(today, offset);
    return {
      id: uid(),
      title,
      subject,
      examId,
      topicId,
      priority,
      date,
      originalDate: date,
      completed,
      createdAt: new Date(Date.now() + Math.random()).toISOString(),
      moves: [],
      source: "manual",
    };
  };
  const day = (a: boolean, b: boolean, c: boolean, e: boolean, glasses = 0): RoutineDay => ({
    water: a,
    meals: b,
    breaks: c,
    sleep: e,
    waterGlasses: glasses,
  });

  const mT1 = uid();
  const mT2 = uid();
  const mT3 = uid();
  const pT1 = uid();
  const pT2 = uid();
  const cT1 = uid();

  return {
    version: 2,
    exams: [
      {
        id: mathsId,
        subject: "Maths",
        date: addDays(today, 3),
        time: "09:30",
        color: "peach",
        weight: 3,
        topics: [
          { id: mT1, examId: mathsId, title: "Linear Algebra & Eigenvalues", status: "revised", confidence: 4 },
          { id: mT2, examId: mathsId, title: "Multivariable Calculus", status: "learning", confidence: 2 },
          { id: mT3, examId: mathsId, title: "Differential Equations", status: "not_started", confidence: 1 },
        ],
      },
      {
        id: physicsId,
        subject: "Physics",
        date: addDays(today, 6),
        time: "14:00",
        color: "mist",
        weight: 2,
        topics: [
          { id: pT1, examId: physicsId, title: "Electromagnetism", status: "confident", confidence: 5 },
          { id: pT2, examId: physicsId, title: "Wave Optics", status: "not_started", confidence: 2 },
        ],
      },
      {
        id: chemId,
        subject: "Chemistry",
        date: addDays(today, 9),
        color: "lilac",
        weight: 2,
        topics: [{ id: cT1, examId: chemId, title: "Reaction Kinetics", status: "learning", confidence: 3 }],
      },
    ],
    tasks: [
      mk("Revise Unit 3 notes", "Maths", "high", -2, false, mathsId, mT2),
      mk("Practice previous-year paper", "Physics", "medium", -2, true, physicsId, pT1),
      mk("Finish lab record", "Chemistry", "high", -1, false, chemId, cT1),
      mk("Summarise Wave Optics", "Physics", "medium", -1, false, physicsId, pT2),
      mk("Solve 20 numericals", "Physics", "low", -1, true, physicsId, pT1),
      mk("Revise formulas", "Maths", "high", 0, false, mathsId, mT1),
      mk("Flashcards for key terms", "Chemistry", "medium", 0, true, chemId, cT1),
    ],
    routines: {
      [addDays(today, -2)]: day(true, true, false, true, 7),
      [addDays(today, -1)]: day(true, false, true, false, 6),
      [today]: day(true, false, false, false, 4),
    },
    focusSessions: [
      {
        id: uid(),
        examId: mathsId,
        subject: "Maths",
        startedAt: `${addDays(today, -1)}T09:00:00.000Z`,
        endedAt: `${addDays(today, -1)}T09:25:00.000Z`,
        durationMinutes: 25,
      },
      {
        id: uid(),
        examId: physicsId,
        subject: "Physics",
        startedAt: `${addDays(today, -1)}T10:15:00.000Z`,
        endedAt: `${addDays(today, -1)}T10:40:00.000Z`,
        durationMinutes: 25,
      },
    ],
    checkIns: {
      [addDays(today, -1)]: { date: addDays(today, -1), energy: 3, mood: 4, stress: 3, note: "Feeling steadier after a nap." },
    },
    settings: { ...DEFAULT_SETTINGS, onboardingCompleted: true },
    dismissedSuggestions: [],
  };
}
