import {
  DailyCheckIn,
  Exam,
  ExamColor,
  FocusSession,
  Move,
  PriorityLevel,
  RoutineDay,
  Task,
  TaskSource,
  Topic,
  TopicStatus,
  UserSettings,
} from "../types";

export interface ExamRow {
  id: string;
  user_id: string;
  subject: string;
  exam_date: string;
  exam_time: string | null;
  color: string;
  weight: number;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface TopicRow {
  id: string;
  user_id: string;
  exam_id: string;
  title: string;
  status: string;
  confidence: number | null;
  last_studied_at: string | null;
  next_review_date: string | null;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  exam_id: string | null;
  topic_id: string | null;
  priority: string;
  planned_date: string;
  original_date: string;
  completed: boolean;
  source: string | null;
  created_at: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface TaskMoveRow {
  id?: string;
  user_id: string;
  task_id: string;
  from_date: string;
  to_date: string;
  moved_at: string;
  deleted_at?: string | null;
}

export interface RoutineDayRow {
  user_id: string;
  date: string;
  water: boolean;
  meals: boolean;
  breaks: boolean;
  sleep: boolean;
  water_glasses: number | null;
  meals_detail: { breakfast: boolean; lunch: boolean; dinner: boolean } | null;
  sleep_hours: number | null;
  bedtime: string | null;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface FocusSessionRow {
  id: string;
  user_id: string;
  task_id: string | null;
  exam_id: string | null;
  subject: string;
  started_at: string;
  ended_at: string;
  duration_minutes: number;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface DailyCheckInRow {
  user_id: string;
  date: string;
  energy: number;
  mood: number;
  stress: number;
  note: string | null;
  updated_at?: string;
  deleted_at?: string | null;
}

export interface ProfileRow {
  id: string;
  display_name: string | null;
  theme: string;
  settings: Partial<UserSettings>;
  dismissed_suggestions: string[];
  schema_version: number;
  updated_at?: string;
}

export function examToRow(exam: Exam, userId: string): ExamRow {
  return {
    id: exam.id,
    user_id: userId,
    subject: exam.subject,
    exam_date: exam.date,
    exam_time: exam.time ?? null,
    color: exam.color,
    weight: exam.weight,
    updated_at: exam.updatedAt,
  };
}

export function rowToExam(row: ExamRow, topics: Topic[] = []): Exam {
  return {
    id: row.id,
    subject: row.subject,
    date: row.exam_date,
    time: row.exam_time ?? undefined,
    color: row.color as ExamColor,
    weight: (row.weight === 1 || row.weight === 2 || row.weight === 3 ? row.weight : 2) as 1 | 2 | 3,
    topics,
    updatedAt: row.updated_at,
  };
}

export function topicToRow(topic: Topic, userId: string): TopicRow {
  return {
    id: topic.id,
    user_id: userId,
    exam_id: topic.examId,
    title: topic.title,
    status: topic.status,
    confidence: topic.confidence ?? null,
    last_studied_at: topic.lastStudiedAt ?? null,
    next_review_date: topic.nextReviewDate ?? null,
    updated_at: topic.updatedAt,
  };
}

export function rowToTopic(row: TopicRow): Topic {
  return {
    id: row.id,
    examId: row.exam_id,
    title: row.title,
    status: row.status as TopicStatus,
    confidence: row.confidence ? (row.confidence as 1 | 2 | 3 | 4 | 5) : undefined,
    lastStudiedAt: row.last_studied_at ?? undefined,
    nextReviewDate: row.next_review_date ?? undefined,
    updatedAt: row.updated_at,
  };
}

export function taskToRow(task: Task, userId: string): TaskRow {
  return {
    id: task.id,
    user_id: userId,
    title: task.title,
    subject: task.subject,
    exam_id: task.examId ?? null,
    topic_id: task.topicId ?? null,
    priority: task.priority,
    planned_date: task.date,
    original_date: task.originalDate,
    completed: task.completed,
    source: task.source ?? null,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
  };
}

export function rowToTask(row: TaskRow, moves: Move[] = []): Task {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject ?? "",
    examId: row.exam_id ?? undefined,
    topicId: row.topic_id ?? undefined,
    priority: row.priority as PriorityLevel,
    date: row.planned_date,
    originalDate: row.original_date,
    completed: row.completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    moves,
    source: (row.source as TaskSource | null) ?? undefined,
  };
}

export function moveToRow(taskId: string, move: Move, userId: string): TaskMoveRow {
  return {
    user_id: userId,
    task_id: taskId,
    from_date: move.from,
    to_date: move.to,
    moved_at: move.at,
  };
}

export function rowToMove(row: TaskMoveRow): Move {
  return {
    from: row.from_date,
    to: row.to_date,
    at: row.moved_at,
  };
}

export function routineToRow(date: string, day: RoutineDay, userId: string): RoutineDayRow {
  return {
    user_id: userId,
    date,
    water: day.water,
    meals: day.meals,
    breaks: day.breaks,
    sleep: day.sleep,
    water_glasses: day.waterGlasses ?? null,
    meals_detail: day.mealsDetail ?? null,
    sleep_hours: day.sleepHours ?? null,
    bedtime: day.bedtime ?? null,
    updated_at: day.updatedAt,
  };
}

export function rowToRoutine(row: RoutineDayRow): RoutineDay {
  return {
    water: row.water,
    meals: row.meals,
    breaks: row.breaks,
    sleep: row.sleep,
    waterGlasses: row.water_glasses ?? undefined,
    mealsDetail: row.meals_detail ?? undefined,
    sleepHours: row.sleep_hours !== null ? Number(row.sleep_hours) : undefined,
    bedtime: row.bedtime ?? undefined,
    updatedAt: row.updated_at,
  };
}

export function focusSessionToRow(session: FocusSession, userId: string): FocusSessionRow {
  return {
    id: session.id,
    user_id: userId,
    task_id: session.taskId ?? null,
    exam_id: session.examId ?? null,
    subject: session.subject,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    duration_minutes: session.durationMinutes,
    updated_at: session.updatedAt,
  };
}

export function rowToFocusSession(row: FocusSessionRow): FocusSession {
  return {
    id: row.id,
    taskId: row.task_id ?? undefined,
    examId: row.exam_id ?? undefined,
    subject: row.subject,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationMinutes: row.duration_minutes,
    updatedAt: row.updated_at,
  };
}

export function checkInToRow(ci: DailyCheckIn, userId: string): DailyCheckInRow {
  return {
    user_id: userId,
    date: ci.date,
    energy: ci.energy,
    mood: ci.mood,
    stress: ci.stress,
    note: ci.note ?? null,
    updated_at: ci.updatedAt,
  };
}

export function rowToCheckIn(row: DailyCheckInRow): DailyCheckIn {
  return {
    date: row.date,
    energy: row.energy as 1 | 2 | 3 | 4 | 5,
    mood: row.mood as 1 | 2 | 3 | 4 | 5,
    stress: row.stress as 1 | 2 | 3 | 4 | 5,
    note: row.note ?? undefined,
    updatedAt: row.updated_at,
  };
}
