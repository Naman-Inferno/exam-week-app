import { isISODate } from "./date";
import { emptyData, emptyRoutine } from "./data";
import {
  AppData,
  AppDataV1,
  AppDataV2,
  DailyCheckIn,
  DEFAULT_DAILY_LIMIT,
  DEFAULT_SETTINGS,
  Exam,
  ExamColor,
  FocusSession,
  MAX_DAILY_LIMIT,
  MIN_DAILY_LIMIT,
  PriorityLevel,
  ROUTINE_KEYS,
  RoutineDay,
  Task,
  TaskSource,
  ThemeMode,
  Tombstones,
  Topic,
  TopicStatus,
  UserSettings,
} from "./types";

export const LEGACY_STORAGE_KEY = "examweek.v1";
export const LEGACY_V2_STORAGE_KEY = "examweek.v2";
export const STORAGE_KEY = "examweek.v3";

const PRIORITIES: PriorityLevel[] = ["high", "medium", "low"];
const TOPIC_STATUSES: TopicStatus[] = ["not_started", "learning", "revised", "confident"];
const EXAM_COLORS: ExamColor[] = ["sage", "peach", "mist", "butter", "lilac"];
const THEMES: ThemeMode[] = ["system", "light", "night", "high-contrast"];
const SOURCES: TaskSource[] = ["manual", "suggested", "spaced_revision"];

export type SyncStatus = "local" | "syncing" | "synced" | "offline" | "error";

export interface StorageAdapterState {
  status: SyncStatus;
  lastSyncedAt?: string;
  error?: string;
}

export interface StorageAdapter {
  load(): Promise<{ data: AppData; notice?: string }> | { data: AppData; notice?: string };
  save(data: AppData): Promise<boolean> | boolean;
  clear(): Promise<void> | void;
  subscribe?(listener: (state: StorageAdapterState) => void): () => void;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

function sanitizeTask(x: unknown): Task | null {
  const t = x as Partial<Task> | null;
  if (!t || typeof t.id !== "string" || typeof t.title !== "string" || !isISODate(t.date)) return null;
  return {
    id: t.id,
    title: t.title,
    subject: typeof t.subject === "string" ? t.subject : "",
    examId: typeof t.examId === "string" ? t.examId : undefined,
    topicId: typeof t.topicId === "string" ? t.topicId : undefined,
    priority: PRIORITIES.includes(t.priority as PriorityLevel) ? (t.priority as PriorityLevel) : "medium",
    date: t.date,
    originalDate: isISODate(t.originalDate) ? t.originalDate : t.date,
    completed: t.completed === true,
    createdAt: typeof t.createdAt === "string" ? t.createdAt : new Date().toISOString(),
    updatedAt: typeof t.updatedAt === "string" ? t.updatedAt : undefined,
    moves: Array.isArray(t.moves)
      ? t.moves.filter((m) => m && isISODate(m.from) && isISODate(m.to) && typeof m.at === "string")
      : [],
    source: SOURCES.includes(t.source as TaskSource) ? (t.source as TaskSource) : undefined,
  };
}

function sanitizeRoutineDay(v: unknown): RoutineDay {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const day = emptyRoutine();
  ROUTINE_KEYS.forEach((k) => {
    day[k] = r[k] === true;
  });
  if (typeof r.waterGlasses === "number" && Number.isFinite(r.waterGlasses)) {
    day.waterGlasses = Math.max(0, Math.round(r.waterGlasses));
  }
  if (r.mealsDetail && typeof r.mealsDetail === "object") {
    const md = r.mealsDetail as Record<string, unknown>;
    day.mealsDetail = {
      breakfast: md.breakfast === true,
      lunch: md.lunch === true,
      dinner: md.dinner === true,
    };
  }
  if (typeof r.sleepHours === "number" && Number.isFinite(r.sleepHours)) {
    day.sleepHours = Math.min(24, Math.max(0, r.sleepHours));
  }
  if (typeof r.bedtime === "string" && /^\d{2}:\d{2}$/.test(r.bedtime)) {
    day.bedtime = r.bedtime;
  }
  return day;
}

function sanitizeTopic(x: unknown, examId: string): Topic | null {
  const t = x as Partial<Topic> | null;
  if (!t || typeof t.id !== "string" || typeof t.title !== "string" || !t.title.trim()) return null;
  const conf = t.confidence;
  return {
    id: t.id,
    examId: typeof t.examId === "string" ? t.examId : examId,
    title: t.title.trim().slice(0, 80),
    status: TOPIC_STATUSES.includes(t.status as TopicStatus) ? (t.status as TopicStatus) : "not_started",
    confidence: typeof conf === "number" && conf >= 1 && conf <= 5 ? (Math.round(conf) as 1 | 2 | 3 | 4 | 5) : undefined,
    lastStudiedAt: typeof t.lastStudiedAt === "string" ? t.lastStudiedAt : undefined,
    nextReviewDate: isISODate(t.nextReviewDate) ? t.nextReviewDate : undefined,
  };
}

function sanitizeExam(x: unknown): Exam | null {
  const e = x as Partial<Exam> | null;
  if (!e || typeof e.id !== "string" || typeof e.subject !== "string" || !e.subject.trim() || !isISODate(e.date)) {
    return null;
  }
  const weight = e.weight === 1 || e.weight === 2 || e.weight === 3 ? e.weight : 2;
  return {
    id: e.id,
    subject: e.subject.trim().slice(0, 30),
    date: e.date,
    time: typeof e.time === "string" && /^\d{2}:\d{2}$/.test(e.time) ? e.time : undefined,
    color: EXAM_COLORS.includes(e.color as ExamColor) ? (e.color as ExamColor) : "sage",
    weight,
    topics: Array.isArray(e.topics)
      ? e.topics.map((t) => sanitizeTopic(t, e.id!)).filter((t): t is Topic => t !== null)
      : [],
  };
}

function sanitizeFocusSession(x: unknown): FocusSession | null {
  const s = x as Partial<FocusSession> | null;
  if (
    !s ||
    typeof s.id !== "string" ||
    typeof s.subject !== "string" ||
    typeof s.startedAt !== "string" ||
    typeof s.endedAt !== "string" ||
    typeof s.durationMinutes !== "number" ||
    !Number.isFinite(s.durationMinutes) ||
    s.durationMinutes <= 0
  ) {
    return null;
  }
  return {
    id: s.id,
    taskId: typeof s.taskId === "string" ? s.taskId : undefined,
    examId: typeof s.examId === "string" ? s.examId : undefined,
    subject: s.subject.slice(0, 30),
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    durationMinutes: Math.min(480, Math.round(s.durationMinutes)),
  };
}

function sanitizeCheckIn(date: string, x: unknown): DailyCheckIn | null {
  const c = x as Partial<DailyCheckIn> | null;
  if (!c || !isISODate(date)) return null;
  const scale = (v: unknown) => clampInt(v, 1, 5, 3) as 1 | 2 | 3 | 4 | 5;
  return {
    date,
    energy: scale(c.energy),
    mood: scale(c.mood),
    stress: scale(c.stress),
    note: typeof c.note === "string" ? c.note.slice(0, 160) : undefined,
  };
}

function sanitizeSettings(x: unknown): UserSettings {
  const s = (x && typeof x === "object" ? x : {}) as Partial<UserSettings>;
  const timeOr = (v: unknown, fallback?: string) =>
    typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : fallback;
  return {
    dailyLimit: clampInt(s.dailyLimit, MIN_DAILY_LIMIT, MAX_DAILY_LIMIT, DEFAULT_DAILY_LIMIT),
    waterGoal: clampInt(s.waterGoal, 1, 20, DEFAULT_SETTINGS.waterGoal),
    focusMinutes: clampInt(s.focusMinutes, 5, 120, DEFAULT_SETTINGS.focusMinutes),
    breakMinutes: clampInt(s.breakMinutes, 1, 30, DEFAULT_SETTINGS.breakMinutes),
    soundEnabled: typeof s.soundEnabled === "boolean" ? s.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    nudgesEnabled: typeof s.nudgesEnabled === "boolean" ? s.nudgesEnabled : DEFAULT_SETTINGS.nudgesEnabled,
    quietHoursStart: timeOr(s.quietHoursStart, DEFAULT_SETTINGS.quietHoursStart),
    quietHoursEnd: timeOr(s.quietHoursEnd, DEFAULT_SETTINGS.quietHoursEnd),
    mealTimes: {
      breakfast: timeOr(s.mealTimes?.breakfast, DEFAULT_SETTINGS.mealTimes?.breakfast),
      lunch: timeOr(s.mealTimes?.lunch, DEFAULT_SETTINGS.mealTimes?.lunch),
      dinner: timeOr(s.mealTimes?.dinner, DEFAULT_SETTINGS.mealTimes?.dinner),
    },
    lowPowerMode: s.lowPowerMode === true,
    theme: THEMES.includes(s.theme as ThemeMode) ? (s.theme as ThemeMode) : "system",
    autoNightEnabled: s.autoNightEnabled === true,
    autoNightHour: clampInt(s.autoNightHour, 0, 23, 22),
    locale: "en",
    onboardingCompleted: s.onboardingCompleted === true,
  };
}

/** Pure migration from v1 schema to v2 without losing any task, move history, or routine anchor. */
export function migrateV1ToV2(v1: AppDataV1): AppDataV2 {
  const routines: Record<string, RoutineDay> = {};
  for (const [date, day] of Object.entries(v1.routines ?? {})) {
    if (!isISODate(date) || !day) continue;
    routines[date] = sanitizeRoutineDay(day);
  }
  return {
    version: 2,
    tasks: (Array.isArray(v1.tasks) ? v1.tasks : []).map(sanitizeTask).filter((t): t is Task => t !== null),
    routines,
    exams: [],
    focusSessions: [],
    checkIns: {},
    settings: { ...DEFAULT_SETTINGS, onboardingCompleted: (v1.tasks?.length ?? 0) > 0 },
    dismissedSuggestions: [],
  };
}

/** Pure migration from v2 schema to v3 (sync-ready with tombstones). */
export function migrateV2ToV3(v2: AppDataV2): AppData {
  return {
    ...v2,
    version: 3,
  };
}

/** Pure migration from v1 directly to v3. */
export function migrateV1ToV3(v1: AppDataV1): AppData {
  return migrateV2ToV3(migrateV1ToV2(v1));
}

function sanitizeTombstones(raw: unknown): Tombstones | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const cleanMap = (m: unknown): Record<string, string> => {
    if (!m || typeof m !== "object") return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(m as Record<string, unknown>)) {
      if (typeof k === "string" && typeof v === "string") out[k] = v;
    }
    return out;
  };
  return {
    tasks: cleanMap(r.tasks),
    exams: cleanMap(r.exams),
    topics: cleanMap(r.topics),
    focusSessions: cleanMap(r.focusSessions),
  };
}

export function sanitize(raw: unknown): AppData {
  if (!raw || typeof raw !== "object") return emptyData();
  const r = raw as Record<string, unknown>;

  // Handle v1 payloads seamlessly via migration
  if (r.version === 1 || (!("version" in r) && ("tasks" in r || "routines" in r))) {
    const tasks = (Array.isArray(r.tasks) ? r.tasks : []).map(sanitizeTask).filter((t): t is Task => t !== null);
    const routines: Record<string, Record<"water" | "meals" | "breaks" | "sleep", boolean>> = {};
    if (r.routines && typeof r.routines === "object") {
      for (const [date, v] of Object.entries(r.routines as Record<string, Record<string, unknown>>)) {
        if (!isISODate(date) || !v) continue;
        const day = { water: false, meals: false, breaks: false, sleep: false };
        ROUTINE_KEYS.forEach((k) => {
          day[k] = v[k] === true;
        });
        routines[date] = day;
      }
    }
    return migrateV1ToV3({ version: 1, tasks, routines });
  }

  const tasks = (Array.isArray(r.tasks) ? r.tasks : []).map(sanitizeTask).filter((t): t is Task => t !== null);
  const routines: AppData["routines"] = {};
  if (r.routines && typeof r.routines === "object") {
    for (const [date, v] of Object.entries(r.routines as Record<string, unknown>)) {
      if (!isISODate(date) || !v) continue;
      routines[date] = sanitizeRoutineDay(v);
    }
  }
  const exams = (Array.isArray(r.exams) ? r.exams : []).map(sanitizeExam).filter((e): e is Exam => e !== null);
  const focusSessions = (Array.isArray(r.focusSessions) ? r.focusSessions : [])
    .map(sanitizeFocusSession)
    .filter((s): s is FocusSession => s !== null);

  const checkIns: AppData["checkIns"] = {};
  if (r.checkIns && typeof r.checkIns === "object") {
    for (const [date, v] of Object.entries(r.checkIns as Record<string, unknown>)) {
      const ci = sanitizeCheckIn(date, v);
      if (ci) checkIns[date] = ci;
    }
  }

  const dismissedSuggestions = Array.isArray(r.dismissedSuggestions)
    ? r.dismissedSuggestions.filter((x): x is string => typeof x === "string").slice(0, 200)
    : [];

  return {
    version: 3,
    tasks,
    routines,
    exams,
    focusSessions,
    checkIns,
    settings: sanitizeSettings(r.settings),
    dismissedSuggestions,
    tombstones: sanitizeTombstones(r.tombstones),
  };
}

export class LocalStorageAdapter implements StorageAdapter {
  load(): { data: AppData; notice?: string } {
    try {
      const rawV3 = localStorage.getItem(STORAGE_KEY);
      if (rawV3) return { data: sanitize(JSON.parse(rawV3)) };

      const rawV2 = localStorage.getItem(LEGACY_V2_STORAGE_KEY);
      if (rawV2) {
        const migrated = sanitize(JSON.parse(rawV2));
        this.save(migrated);
        return { data: migrated };
      }

      const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawV1) {
        const migrated = sanitize(JSON.parse(rawV1));
        this.save(migrated);
        return {
          data: migrated,
          notice: "Welcome back! Your v1 checklist was safely upgraded with exam planning.",
        };
      }
      return { data: emptyData() };
    } catch {
      return {
        data: emptyData(),
        notice: "Your saved data could not be read, so we started a fresh checklist.",
      };
    }
  }

  save(d: AppData): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
      return true;
    } catch {
      return false;
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_V2_STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  subscribe(listener: (state: StorageAdapterState) => void): () => void {
    listener({ status: "local" });
    return () => {};
  }
}

export const localStorageAdapter = new LocalStorageAdapter();
export const defaultStorage: StorageAdapter = localStorageAdapter;
export const loadData = () => defaultStorage.load();
export const saveData = (d: AppData) => defaultStorage.save(d);
