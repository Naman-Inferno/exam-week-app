"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as D from "@/lib/data";
import * as E from "@/lib/exams";
import * as F from "@/lib/focus";
import * as P from "@/lib/planner";
import { todayISO } from "@/lib/date";
import { defaultStorage } from "@/lib/storage";
import {
  AppData,
  DailyCheckIn,
  Exam,
  ExamColor,
  PriorityLevel,
  RoutineDay,
  RoutineKey,
  TaskSource,
  TopicStatus,
  UserSettings,
} from "@/lib/types";

type Err = string | undefined;

interface Store {
  ready: boolean;
  today: string;
  data: AppData;
  dailyLimit: number;
  lastBump: E.TopicBump | null;
  dismissBump: () => void;
  undoLastBump: () => void;
  addTask: (i: {
    title: string;
    subject: string;
    priority: PriorityLevel;
    date: string;
    examId?: string;
    topicId?: string;
    source?: TaskSource;
  }) => Err;
  updateTask: (
    id: string,
    p: { title: string; subject: string; priority: PriorityLevel; examId?: string; topicId?: string },
  ) => Err;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  toggleRoutine: (date: string, key: RoutineKey) => void;
  updateRoutineDay: (date: string, patch: Partial<RoutineDay>) => void;
  rescheduleTask: (id: string, to: string) => Err;
  addExam: (i: { subject: string; date: string; time?: string; color: ExamColor; weight: 1 | 2 | 3 }) => Err;
  updateExam: (id: string, patch: Partial<Pick<Exam, "subject" | "date" | "time" | "color" | "weight">>) => Err;
  deleteExam: (id: string) => void;
  addTopic: (examId: string, title: string) => Err;
  updateTopicStatus: (
    examId: string,
    topicId: string,
    status: TopicStatus,
    confidence?: 1 | 2 | 3 | 4 | 5,
  ) => Err;
  deleteTopic: (examId: string, topicId: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  acceptSuggestion: (s: P.PrioritySuggestion) => Err;
  dismissSuggestion: (key: string) => void;
  applyRebalance: (moves: P.RebalanceMove[]) => void;
  logFocusSession: (i: {
    taskId?: string;
    examId?: string;
    subject: string;
    startedAt: string;
    endedAt: string;
    durationMinutes: number;
  }) => void;
  saveCheckIn: (c: DailyCheckIn) => void;
  moveRestToTomorrow: (keepTaskId?: string) => { movedCount: number; skippedCount: number };
  commitData: (next: AppData) => void;
  loadDemo: () => void;
  clearAll: () => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(D.emptyData());
  const [today, setToday] = useState("");
  const [notice, setNotice] = useState<string | undefined>();
  const [lastBump, setLastBump] = useState<E.TopicBump | null>(null);
  const ref = useRef(data);

  useEffect(() => {
    const { data: loaded, notice: n } = defaultStorage.load();
    ref.current = loaded;
    setData(loaded);
    setNotice(n);
    setToday(todayISO());
    const refresh = () => setToday(todayISO());
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = data.settings.theme;
    document.documentElement.dataset.lowPower = data.settings.lowPowerMode ? "true" : "false";
  }, [data.settings.theme, data.settings.lowPowerMode]);

  const commit = useCallback((next: AppData) => {
    ref.current = next;
    setData(next);
    if (!defaultStorage.save(next)) {
      setNotice("Changes could not be saved in this browser (storage may be full or blocked).");
    }
  }, []);

  const run = useCallback(
    (fn: (d: AppData) => D.Result): Err => {
      const r = fn(ref.current);
      if (!r.error) commit(r.data);
      return r.error;
    },
    [commit],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const res = E.completeTaskWithTopicBump(ref.current, id);
      commit(res.data);
      if (res.bump) setLastBump(res.bump);
    },
    [commit],
  );

  const undoLastBump = useCallback(() => {
    if (!lastBump) return;
    run((d) => E.undoTopicBump(d, lastBump));
    setLastBump(null);
  }, [lastBump, run]);

  const store = useMemo<Store>(
    () => ({
      ready: today !== "",
      today,
      data,
      dailyLimit: D.dailyLimitOf(data),
      lastBump,
      dismissBump: () => setLastBump(null),
      undoLastBump,
      addTask: (i) => run((d) => D.addTask(d, i)),
      updateTask: (id, p) => run((d) => D.updateTask(d, id, p)),
      deleteTask: (id) => void run((d) => D.deleteTask(d, id)),
      toggleTask,
      toggleRoutine: (date, key) => void run((d) => D.toggleRoutine(d, date, key)),
      updateRoutineDay: (date, patch) => void run((d) => D.updateRoutineDay(d, date, patch)),
      rescheduleTask: (id, to) => run((d) => D.rescheduleTask(d, id, to)),
      addExam: (i) => run((d) => E.addExam(d, i)),
      updateExam: (id, patch) => run((d) => E.updateExam(d, id, patch)),
      deleteExam: (id) => void run((d) => E.deleteExam(d, id)),
      addTopic: (examId, title) => run((d) => E.addTopic(d, examId, title)),
      updateTopicStatus: (examId, topicId, status, confidence) =>
        run((d) => E.updateTopicStatus(d, examId, topicId, status, confidence)),
      deleteTopic: (examId, topicId) => void run((d) => E.deleteTopic(d, examId, topicId)),
      updateSettings: (patch) => void run((d) => D.updateSettings(d, patch)),
      acceptSuggestion: (s) => run((d) => P.acceptSuggestion(d, s)),
      dismissSuggestion: (key) => void run((d) => P.dismissSuggestion(d, key)),
      applyRebalance: (moves) => commit(P.applyRebalance(ref.current, moves)),
      logFocusSession: (i) => void run((d) => F.logFocusSession(d, i)),
      saveCheckIn: (c) => void run((d) => F.saveCheckIn(d, c)),
      moveRestToTomorrow: (keepTaskId) => {
        const res = F.moveRemainingTasksToTomorrow(ref.current, todayISO(), keepTaskId);
        commit(res.data);
        return { movedCount: res.movedCount, skippedCount: res.skippedCount };
      },
      commitData: commit,
      loadDemo: () => commit(D.demoData(todayISO())),
      clearAll: () => {
        defaultStorage.clear();
        commit(D.emptyData());
      },
    }),
    [data, today, lastBump, undoLastBump, run, toggleTask, commit],
  );

  return (
    <Ctx.Provider value={store}>
      {notice && (
        <div role="alert" className="mx-auto mt-3 flex max-w-5xl items-center justify-between gap-3 rounded-2xl bg-butter-100 px-4 py-2.5 text-sm text-butter-700">
          <span>{notice}</span>
          <button className="font-semibold underline" onClick={() => setNotice(undefined)}>
            Dismiss
          </button>
        </div>
      )}
      {lastBump && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-3 flex max-w-5xl items-center justify-between gap-3 rounded-2xl bg-sage-100 px-4 py-2.5 text-sm text-sage-700"
        >
          <span>
            Nice work! <strong>{lastBump.topicTitle}</strong> moved to{" "}
            <span className="font-medium capitalize">{lastBump.nextStatus.replace("_", " ")}</span>.
          </span>
          <div className="flex items-center gap-3">
            <button className="font-semibold underline" onClick={undoLastBump}>
              Undo
            </button>
            <button className="text-ink-soft hover:underline" onClick={() => setLastBump(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}
      {store.ready ? (
        children
      ) : (
        <div className="mx-auto max-w-5xl animate-pulse px-4 py-10 text-ink-soft">Loading your checklist…</div>
      )}
    </Ctx.Provider>
  );
}
