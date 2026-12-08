export type PriorityLevel = "high" | "medium" | "low";
export type RoutineKey = "water" | "meals" | "breaks" | "sleep";
export type TopicStatus = "not_started" | "learning" | "revised" | "confident";
export type ExamColor = "sage" | "peach" | "mist" | "butter" | "lilac";
export type ThemeMode = "system" | "light" | "night" | "high-contrast";
export type ResolvedTheme = "light" | "night" | "high-contrast";
export type TaskSource = "manual" | "suggested" | "spaced_revision";

export interface Move {
  from: string;
  to: string;
  at: string;
}

export interface Task {
  id: string;
  title: string;
  subject: string;
  examId?: string;
  topicId?: string;
  priority: PriorityLevel;
  /** Day the task is currently planned for (YYYY-MM-DD). */
  date: string;
  /** Day it was first planned for. Never changes, so nothing is lost when rescheduling. */
  originalDate: string;
  completed: boolean;
  createdAt: string;
  updatedAt?: string;
  moves: Move[];
  source?: TaskSource;
}

export interface Topic {
  id: string;
  examId: string;
  title: string;
  status: TopicStatus;
  confidence?: 1 | 2 | 3 | 4 | 5;
  lastStudiedAt?: string;
  nextReviewDate?: string;
  updatedAt?: string;
}

export interface Exam {
  id: string;
  subject: string;
  date: string;
  time?: string;
  color: ExamColor;
  weight: 1 | 2 | 3;
  topics: Topic[];
  updatedAt?: string;
}

export interface MealsDetail {
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
}

export interface RoutineDay {
  water: boolean;
  meals: boolean;
  breaks: boolean;
  sleep: boolean;
  waterGlasses?: number;
  mealsDetail?: MealsDetail;
  sleepHours?: number;
  bedtime?: string;
  updatedAt?: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  examId?: string;
  subject: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  updatedAt?: string;
}

export interface DailyCheckIn {
  date: string;
  energy: 1 | 2 | 3 | 4 | 5;
  mood: 1 | 2 | 3 | 4 | 5;
  stress: 1 | 2 | 3 | 4 | 5;
  note?: string;
  updatedAt?: string;
}

export interface MealTimes {
  breakfast?: string;
  lunch?: string;
  dinner?: string;
}

export interface UserSettings {
  dailyLimit: number;
  waterGoal: number;
  focusMinutes: number;
  breakMinutes: number;
  soundEnabled: boolean;
  nudgesEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  mealTimes?: MealTimes;
  lowPowerMode: boolean;
  theme: ThemeMode;
  autoNightEnabled?: boolean;
  autoNightHour?: number;
  locale: "en";
  onboardingCompleted: boolean;
}

export interface AppDataV1 {
  version: 1;
  tasks: Task[];
  routines: Record<string, Record<RoutineKey, boolean>>;
}

export interface AppDataV2 {
  version: 2;
  tasks: Task[];
  routines: Record<string, RoutineDay>;
  exams: Exam[];
  focusSessions: FocusSession[];
  checkIns: Record<string, DailyCheckIn>;
  settings: UserSettings;
  dismissedSuggestions: string[];
}

export interface Tombstones {
  tasks: Record<string, string>;
  exams: Record<string, string>;
  topics: Record<string, string>;
  focusSessions: Record<string, string>;
}

export interface AppData {
  version: 3;
  tasks: Task[];
  routines: Record<string, RoutineDay>;
  exams: Exam[];
  focusSessions: FocusSession[];
  checkIns: Record<string, DailyCheckIn>;
  settings: UserSettings;
  dismissedSuggestions: string[];
  tombstones?: Tombstones;
}

export const DEFAULT_DAILY_LIMIT = 3;
export const MIN_DAILY_LIMIT = 2;
export const MAX_DAILY_LIMIT = 5;
export const MAX_TASKS_PER_DAY = DEFAULT_DAILY_LIMIT;
export const ROUTINE_KEYS: RoutineKey[] = ["water", "meals", "breaks", "sleep"];

export const DEFAULT_SETTINGS: UserSettings = {
  dailyLimit: DEFAULT_DAILY_LIMIT,
  waterGoal: 8,
  focusMinutes: 25,
  breakMinutes: 5,
  soundEnabled: true,
  nudgesEnabled: true,
  quietHoursStart: "23:00",
  quietHoursEnd: "07:00",
  mealTimes: { breakfast: "08:00", lunch: "13:00", dinner: "20:00" },
  lowPowerMode: false,
  theme: "system",
  autoNightEnabled: false,
  autoNightHour: 22,
  locale: "en",
  onboardingCompleted: false,
};
