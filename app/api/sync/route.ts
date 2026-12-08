import { NextResponse } from "next/server";
import { emptyData } from "@/lib/data";
import {
  checkInToRow,
  DailyCheckInRow,
  examToRow,
  ExamRow,
  focusSessionToRow,
  FocusSessionRow,
  moveToRow,
  ProfileRow,
  routineToRow,
  RoutineDayRow,
  rowToCheckIn,
  rowToExam,
  rowToFocusSession,
  rowToMove,
  rowToRoutine,
  rowToTask,
  rowToTopic,
  taskToRow,
  TaskMoveRow,
  TaskRow,
  topicToRow,
  TopicRow,
} from "@/lib/db/mappers";
import { validateServerPayload } from "@/lib/db/sync";
import { sanitize } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AppData, DEFAULT_SETTINGS, Move, Tombstones, Topic } from "@/lib/types";

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Cloud sync not configured." }, { status: 503 });
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Service unavailable." }, { status: 503 });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profileRes, examsRes, topicsRes, tasksRes, movesRes, routinesRes, sessionsRes, checkInsRes] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("exams").select("*").eq("user_id", user.id),
      supabase.from("topics").select("*").eq("user_id", user.id),
      supabase.from("tasks").select("*").eq("user_id", user.id),
      supabase.from("task_moves").select("*").eq("user_id", user.id).is("deleted_at", null),
      supabase.from("routine_days").select("*").eq("user_id", user.id).is("deleted_at", null),
      supabase.from("focus_sessions").select("*").eq("user_id", user.id),
      supabase.from("daily_check_ins").select("*").eq("user_id", user.id).is("deleted_at", null),
    ]);

  const tombstones: Tombstones = { tasks: {}, exams: {}, topics: {}, focusSessions: {} };

  const activeTopicsByExam = new Map<string, Topic[]>();
  for (const r of (topicsRes.data ?? []) as TopicRow[]) {
    if (r.deleted_at) {
      tombstones.topics[r.id] = r.deleted_at;
    } else {
      const list = activeTopicsByExam.get(r.exam_id) ?? [];
      list.push(rowToTopic(r));
      activeTopicsByExam.set(r.exam_id, list);
    }
  }

  const exams = [];
  for (const r of (examsRes.data ?? []) as ExamRow[]) {
    if (r.deleted_at) {
      tombstones.exams[r.id] = r.deleted_at;
    } else {
      exams.push(rowToExam(r, activeTopicsByExam.get(r.id) ?? []));
    }
  }

  const movesByTask = new Map<string, Move[]>();
  for (const m of (movesRes.data ?? []) as TaskMoveRow[]) {
    const list = movesByTask.get(m.task_id) ?? [];
    list.push(rowToMove(m));
    movesByTask.set(m.task_id, list);
  }

  const tasks = [];
  for (const r of (tasksRes.data ?? []) as TaskRow[]) {
    if (r.deleted_at) {
      tombstones.tasks[r.id] = r.deleted_at;
    } else {
      tasks.push(rowToTask(r, movesByTask.get(r.id) ?? []));
    }
  }

  const routines: AppData["routines"] = {};
  for (const r of (routinesRes.data ?? []) as RoutineDayRow[]) {
    routines[r.date] = rowToRoutine(r);
  }

  const focusSessions = [];
  for (const r of (sessionsRes.data ?? []) as FocusSessionRow[]) {
    if (r.deleted_at) {
      tombstones.focusSessions[r.id] = r.deleted_at;
    } else {
      focusSessions.push(rowToFocusSession(r));
    }
  }

  const checkIns: AppData["checkIns"] = {};
  for (const r of (checkInsRes.data ?? []) as DailyCheckInRow[]) {
    checkIns[r.date] = rowToCheckIn(r);
  }

  const profile = profileRes.data as ProfileRow | null;
  const base = emptyData();
  const rawData: AppData = {
    version: 3,
    tasks,
    routines,
    exams,
    focusSessions,
    checkIns,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(profile?.settings ?? {}),
      theme: (profile?.theme as AppData["settings"]["theme"]) ?? DEFAULT_SETTINGS.theme,
    },
    dismissedSuggestions: profile?.dismissed_suggestions ?? base.dismissedSuggestions,
    tombstones,
  };

  return NextResponse.json({ data: sanitize(rawData) });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Cloud sync not configured." }, { status: 503 });
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Service unavailable." }, { status: 503 });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validated = validateServerPayload(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const d = validated.data;
  const uid = user.id;

  // 1. Profile + settings
  const { error: profileErr } = await supabase.from("profiles").upsert({
    id: uid,
    theme: d.settings.theme,
    settings: d.settings,
    dismissed_suggestions: d.dismissedSuggestions,
    schema_version: 3,
  });
  if (profileErr) return NextResponse.json({ error: "Could not save profile settings." }, { status: 500 });

  // 2. Exams & Topics
  if (d.exams.length > 0) {
    const { error: examErr } = await supabase.from("exams").upsert(d.exams.map((e) => examToRow(e, uid)));
    if (examErr) return NextResponse.json({ error: "Could not save exams." }, { status: 500 });

    const topics = d.exams.flatMap((e) => e.topics.map((tp) => topicToRow(tp, uid)));
    if (topics.length > 0) {
      const { error: topicErr } = await supabase.from("topics").upsert(topics);
      if (topicErr) return NextResponse.json({ error: "Could not save topics." }, { status: 500 });
    }
  }

  // 3. Tasks & Task Moves
  if (d.tasks.length > 0) {
    const { error: taskErr } = await supabase.from("tasks").upsert(d.tasks.map((t) => taskToRow(t, uid)));
    if (taskErr) return NextResponse.json({ error: "Could not save tasks." }, { status: 500 });

    const taskIds = d.tasks.map((t) => t.id);
    await supabase.from("task_moves").delete().eq("user_id", uid).in("task_id", taskIds);
    const moveRows = d.tasks.flatMap((t) => t.moves.map((m) => moveToRow(t.id, m, uid)));
    if (moveRows.length > 0) {
      const { error: moveErr } = await supabase.from("task_moves").insert(moveRows);
      if (moveErr) return NextResponse.json({ error: "Could not save task history." }, { status: 500 });
    }
  }

  // 4. Routine days
  const routineRows = Object.entries(d.routines).map(([date, day]) => routineToRow(date, day, uid));
  if (routineRows.length > 0) {
    const { error: routineErr } = await supabase
      .from("routine_days")
      .upsert(routineRows, { onConflict: "user_id,date" });
    if (routineErr) return NextResponse.json({ error: "Could not save routines." }, { status: 500 });
  }

  // 5. Focus sessions
  if (d.focusSessions.length > 0) {
    const { error: sessionErr } = await supabase
      .from("focus_sessions")
      .upsert(d.focusSessions.map((s) => focusSessionToRow(s, uid)));
    if (sessionErr) return NextResponse.json({ error: "Could not save focus sessions." }, { status: 500 });
  }

  // 6. Daily check-ins
  const checkInRows = Object.values(d.checkIns).map((ci) => checkInToRow(ci, uid));
  if (checkInRows.length > 0) {
    const { error: ciErr } = await supabase
      .from("daily_check_ins")
      .upsert(checkInRows, { onConflict: "user_id,date" });
    if (ciErr) return NextResponse.json({ error: "Could not save check-ins." }, { status: 500 });
  }

  // 7. Soft-delete tombstones
  const tomb = d.tombstones;
  if (tomb) {
    const softDelete = async (table: string, map: Record<string, string>) => {
      for (const [id, deletedAt] of Object.entries(map)) {
        await supabase.from(table).update({ deleted_at: deletedAt }).eq("user_id", uid).eq("id", id);
      }
    };
    await softDelete("tasks", tomb.tasks);
    await softDelete("topics", tomb.topics);
    await softDelete("exams", tomb.exams);
    await softDelete("focus_sessions", tomb.focusSessions);
  }

  return NextResponse.json({ ok: true, syncedAt: new Date().toISOString() });
}
