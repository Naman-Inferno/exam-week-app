export type PriorityLevel = "high" | "medium" | "low";
export type RoutineKey = "water" | "meals" | "breaks" | "sleep";
export type RoutineDay = Record<RoutineKey, boolean>;

export interface Move { from: string; to: string; at: string }

export interface Task {
  id: string;
  title: string;
  subject: string;
  priority: PriorityLevel;
  /** Day the task is currently planned for (YYYY-MM-DD). */
  date: string;
  /** Day it was first planned for. Never changes, so nothing is lost when rescheduling. */
  originalDate: string;
  completed: boolean;
  createdAt: string;
  moves: Move[];
}

export interface AppData {
  version: 1;
  tasks: Task[];
  routines: Record<string, RoutineDay>;
}

export const MAX_TASKS_PER_DAY = 3;
export const ROUTINE_KEYS: RoutineKey[] = ["water", "meals", "breaks", "sleep"];
