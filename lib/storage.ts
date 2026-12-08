import { isISODate } from "./date";
import { emptyData, emptyRoutine } from "./data";
import { AppData, PriorityLevel, ROUTINE_KEYS, Task } from "./types";

export const STORAGE_KEY = "examweek.v1";
const PRIORITIES: PriorityLevel[] = ["high", "medium", "low"];

function sanitizeTask(x: unknown): Task | null {
  const t = x as Partial<Task> | null;
  if (!t || typeof t.id !== "string" || typeof t.title !== "string" || !isISODate(t.date)) return null;
  return {
    id: t.id, title: t.title, subject: typeof t.subject === "string" ? t.subject : "",
    priority: PRIORITIES.includes(t.priority as PriorityLevel) ? (t.priority as PriorityLevel) : "medium",
    date: t.date, originalDate: isISODate(t.originalDate) ? t.originalDate : t.date,
    completed: t.completed === true, createdAt: typeof t.createdAt === "string" ? t.createdAt : new Date().toISOString(),
    moves: Array.isArray(t.moves) ? t.moves.filter((m) => m && isISODate(m.from) && isISODate(m.to)) : [],
  };
}

export function sanitize(raw: unknown): AppData {
  const r = raw as { tasks?: unknown[]; routines?: Record<string, Record<string, unknown>> } | null;
  if (!r || typeof r !== "object") return emptyData();
  const tasks = (Array.isArray(r.tasks) ? r.tasks : []).map(sanitizeTask).filter((t): t is Task => t !== null);
  const routines: AppData["routines"] = {};
  for (const [date, v] of Object.entries(r.routines ?? {})) {
    if (!isISODate(date) || !v) continue;
    const day = emptyRoutine();
    ROUTINE_KEYS.forEach((k) => (day[k] = v[k] === true));
    routines[date] = day;
  }
  return { version: 1, tasks, routines };
}

export function loadData(): { data: AppData; notice?: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: emptyData() };
    return { data: sanitize(JSON.parse(raw)) };
  } catch {
    return { data: emptyData(), notice: "Your saved data could not be read, so we started a fresh checklist." };
  }
}

export function saveData(d: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
