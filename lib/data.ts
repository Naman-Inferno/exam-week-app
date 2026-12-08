import { addDays } from "./date";
import { AppData, MAX_TASKS_PER_DAY, PriorityLevel, RoutineDay, RoutineKey, ROUTINE_KEYS, Task } from "./types";

export type Result = { data: AppData; error?: string };
const fail = (data: AppData, error: string): Result => ({ data, error });
const ok = (data: AppData): Result => ({ data });

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const emptyRoutine = (): RoutineDay => ({ water: false, meals: false, breaks: false, sleep: false });
export const emptyData = (): AppData => ({ version: 1, tasks: [], routines: {} });

const RANK: Record<PriorityLevel, number> = { high: 0, medium: 1, low: 2 };
const FULL = `That day already has ${MAX_TASKS_PER_DAY} priorities. Three is plenty, so try another day.`;

/* ---------- selectors ---------- */
export const tasksOn = (d: AppData, date: string) =>
  d.tasks
    .filter((t) => t.date === date)
    .sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.createdAt.localeCompare(b.createdAt));

export const unfinishedBefore = (d: AppData, today: string) =>
  d.tasks.filter((t) => !t.completed && t.date < today).sort((a, b) => a.date.localeCompare(b.date) || RANK[a.priority] - RANK[b.priority]);

export const routineOn = (d: AppData, date: string): RoutineDay => d.routines[date] ?? emptyRoutine();
export const routineCount = (r: RoutineDay) => ROUTINE_KEYS.filter((k) => r[k]).length;

export function summary(d: AppData, date: string) {
  const tasks = tasksOn(d, date);
  const tasksDone = tasks.filter((t) => t.completed).length;
  const routineDone = routineCount(routineOn(d, date));
  const total = tasks.length + ROUTINE_KEYS.length;
  return {
    tasksDone, tasksTotal: tasks.length, routineDone, routineTotal: ROUTINE_KEYS.length,
    percent: Math.round(((tasksDone + routineDone) / total) * 100),
  };
}

/* ---------- mutations (pure) ---------- */
function validateText(title: string, subject: string) {
  if (!title.trim()) return "Please write a task first.";
  if (title.trim().length > 80) return "Keep the task under 80 characters so it stays easy to scan.";
  if (subject.trim().length > 30) return "Subject should be under 30 characters.";
  return undefined;
}

export function addTask(d: AppData, i: { title: string; subject: string; priority: PriorityLevel; date: string }): Result {
  const err = validateText(i.title, i.subject);
  if (err) return fail(d, err);
  if (tasksOn(d, i.date).length >= MAX_TASKS_PER_DAY) return fail(d, FULL);
  const task: Task = {
    id: uid(), title: i.title.trim(), subject: i.subject.trim(), priority: i.priority,
    date: i.date, originalDate: i.date, completed: false, createdAt: new Date().toISOString(), moves: [],
  };
  return ok({ ...d, tasks: [...d.tasks, task] });
}

export function updateTask(d: AppData, id: string, p: { title: string; subject: string; priority: PriorityLevel }): Result {
  const err = validateText(p.title, p.subject);
  if (err) return fail(d, err);
  if (!d.tasks.some((t) => t.id === id)) return fail(d, "That task no longer exists.");
  return ok({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, title: p.title.trim(), subject: p.subject.trim(), priority: p.priority } : t)) });
}

export const deleteTask = (d: AppData, id: string): Result => ok({ ...d, tasks: d.tasks.filter((t) => t.id !== id) });

export const toggleTask = (d: AppData, id: string): Result =>
  ok({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)) });

export function toggleRoutine(d: AppData, date: string, key: RoutineKey): Result {
  const cur = routineOn(d, date);
  return ok({ ...d, routines: { ...d.routines, [date]: { ...cur, [key]: !cur[key] } } });
}

/** Moves a task to another day. Title, priority and originalDate are kept; the move is logged. */
export function rescheduleTask(d: AppData, id: string, to: string): Result {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return fail(d, "That task no longer exists.");
  if (t.completed) return fail(d, "This task is already done, so there is nothing to move.");
  if (t.date === to) return fail(d, "The task is already planned for that day.");
  if (tasksOn(d, to).length >= MAX_TASKS_PER_DAY) return fail(d, FULL);
  const moved: Task = { ...t, date: to, moves: [...t.moves, { from: t.date, to, at: new Date().toISOString() }] };
  return ok({ ...d, tasks: d.tasks.map((x) => (x.id === id ? moved : x)) });
}

/** Demo data so the catch-up flow can be shown without waiting a day. */
export function demoData(today: string): AppData {
  const mk = (title: string, subject: string, priority: PriorityLevel, offset: number, completed: boolean): Task => {
    const date = addDays(today, offset);
    return { id: uid(), title, subject, priority, date, originalDate: date, completed, createdAt: new Date(Date.now() + Math.random()).toISOString(), moves: [] };
  };
  const day = (a: boolean, b: boolean, c: boolean, e: boolean): RoutineDay => ({ water: a, meals: b, breaks: c, sleep: e });
  return {
    version: 1,
    tasks: [
      mk("Revise Unit 3 notes", "Maths", "high", -2, false),
      mk("Practice previous-year paper", "Physics", "medium", -2, true),
      mk("Finish lab record", "Chemistry", "high", -1, false),
      mk("Summarise Chapter 5", "Biology", "medium", -1, false),
      mk("Solve 20 numericals", "Physics", "low", -1, true),
      mk("Revise formulas", "Maths", "high", 0, false),
      mk("Flashcards for key terms", "Biology", "medium", 0, true),
    ],
    routines: {
      [addDays(today, -2)]: day(true, true, false, true),
      [addDays(today, -1)]: day(true, false, true, false),
      [today]: day(true, false, false, false),
    },
  };
}
