"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as D from "@/lib/data";
import * as E from "@/lib/exams";
import * as F from "@/lib/focus";
import * as P from "@/lib/planner";
import { todayISO } from "@/lib/date";
import { createBackupBeforeCloudSync, SupabaseAdapter } from "@/lib/db/supabase-adapter";
import { hasMeaningfulData, mergeAppData, trackChangesAndTombstones } from "@/lib/db/sync";
import { defaultStorage, localStorageAdapter, StorageAdapter, StorageAdapterState } from "@/lib/storage";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { resolveTheme, THEME_PREF_KEY } from "@/lib/theme";
import { MigrationModal } from "./MigrationModal";
import {
  AppData,
  DailyCheckIn,
  Exam,
  ExamColor,
  PriorityLevel,
  ResolvedTheme,
  RoutineDay,
  RoutineKey,
  TaskSource,
  TopicStatus,
  UserSettings,
} from "@/lib/types";

type Err = string | undefined;

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

interface Store {
  ready: boolean;
  today: string;
  data: AppData;
  resolvedTheme: ResolvedTheme;
  syncState: StorageAdapterState;
  authUser: AuthUser | null;
  authReady: boolean;
  signOut: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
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

export function StoreProvider({ children, adapter: injectedAdapter }: { children: ReactNode; adapter?: StorageAdapter }) {
  const [data, setData] = useState<AppData>(D.emptyData());
  const [dataLoaded, setDataLoaded] = useState(false);
  const [today, setToday] = useState("");
  const [prefersDark, setPrefersDark] = useState(false);
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const [syncState, setSyncState] = useState<StorageAdapterState>({ status: "local" });
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [migrationOpen, setMigrationOpen] = useState(false);
  const [migrationBusy, setMigrationBusy] = useState(false);
  const [cloudSyncAllowed, setCloudSyncAllowed] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const [lastBump, setLastBump] = useState<E.TopicBump | null>(null);
  const ref = useRef(data);

  const adapter = useMemo<StorageAdapter>(() => {
    if (injectedAdapter) return injectedAdapter;
    if (authUser && cloudSyncAllowed) return new SupabaseAdapter(authUser.id);
    return defaultStorage;
  }, [injectedAdapter, authUser, cloudSyncAllowed]);

  const refreshAuthUser = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setAuthUser(null);
      setAuthReady(true);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const metaName = (user.user_metadata?.display_name || user.user_metadata?.full_name || "") as string;
      setAuthUser({ id: user.id, email: user.email ?? "", displayName: metaName });
    } else {
      setAuthUser(null);
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    void refreshAuthUser();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (u) {
        const metaName = (u.user_metadata?.display_name || u.user_metadata?.full_name || "") as string;
        setAuthUser({ id: u.id, email: u.email ?? "", displayName: metaName });
      } else {
        setAuthUser(null);
      }
      setAuthReady(true);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [refreshAuthUser]);

  const signOut = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    setAuthUser(null);
    setCloudSyncAllowed(false);
    setMigrationOpen(false);
  }, []);

  useEffect(() => {
    if (injectedAdapter || !authReady) return;
    if (!authUser) {
      setCloudSyncAllowed(false);
      setMigrationOpen(false);
      return;
    }
    const migratedKey = `examweek.migrated.${authUser.id}`;
    let alreadyMigrated = false;
    try {
      alreadyMigrated = localStorage.getItem(migratedKey) === "1";
    } catch {
      alreadyMigrated = false;
    }
    const localSnapshot = localStorageAdapter.load().data;
    if (!alreadyMigrated && hasMeaningfulData(localSnapshot)) {
      setMigrationOpen(true);
      setCloudSyncAllowed(false);
    } else {
      setCloudSyncAllowed(true);
    }
  }, [authUser, authReady, injectedAdapter]);

  const handleMigrationMerge = useCallback(async () => {
    if (!authUser) return;
    setMigrationBusy(true);
    try {
      const localSnapshot = localStorageAdapter.load().data;
      createBackupBeforeCloudSync(localSnapshot);
      const cloudAdapter = new SupabaseAdapter(authUser.id);
      const { data: remoteData } = await cloudAdapter.load();
      const merged = mergeAppData(localSnapshot, remoteData);
      const ok = await cloudAdapter.pushToCloud(merged);
      if (ok) {
        try {
          localStorage.setItem(`examweek.migrated.${authUser.id}`, "1");
        } catch {
          // ignore
        }
        ref.current = merged;
        setData(merged);
        defaultStorage.save(merged);
        setMigrationOpen(false);
        setCloudSyncAllowed(true);
      } else {
        setNotice("Could not reach your account right now. Your plan is still safe on this device.");
        setMigrationOpen(false);
      }
    } finally {
      setMigrationBusy(false);
    }
  }, [authUser]);

  const handleMigrationStartFresh = useCallback(async () => {
    if (!authUser) return;
    setMigrationBusy(true);
    try {
      const localSnapshot = localStorageAdapter.load().data;
      createBackupBeforeCloudSync(localSnapshot);
      const cloudAdapter = new SupabaseAdapter(authUser.id);
      const { data: remoteData } = await cloudAdapter.load();
      try {
        localStorage.setItem(`examweek.migrated.${authUser.id}`, "1");
      } catch {
        // ignore
      }
      ref.current = remoteData;
      setData(remoteData);
      defaultStorage.save(remoteData);
      setMigrationOpen(false);
      setCloudSyncAllowed(true);
    } finally {
      setMigrationBusy(false);
    }
  }, [authUser]);

  const handleMigrationNotNow = useCallback(() => {
    setMigrationOpen(false);
    setCloudSyncAllowed(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve(adapter.load()).then(({ data: loaded, notice: n }) => {
      if (!active) return;
      ref.current = loaded;
      setData(loaded);
      setDataLoaded(true);
      setNotice(n);
    });
    const unsub = adapter.subscribe ? adapter.subscribe(setSyncState) : undefined;
    setToday(todayISO());
    setCurrentHour(new Date().getHours());

    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (mq) {
      setPrefersDark(mq.matches);
      const onMedia = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
      mq.addEventListener("change", onMedia);
      const refresh = () => {
        setToday(todayISO());
        setCurrentHour(new Date().getHours());
      };
      const hourTimer = window.setInterval(() => setCurrentHour(new Date().getHours()), 60_000);
      window.addEventListener("focus", refresh);
      document.addEventListener("visibilitychange", refresh);
      return () => {
        active = false;
        unsub?.();
        mq.removeEventListener("change", onMedia);
        window.clearInterval(hourTimer);
        window.removeEventListener("focus", refresh);
        document.removeEventListener("visibilitychange", refresh);
      };
    }

    const refresh = () => {
      setToday(todayISO());
      setCurrentHour(new Date().getHours());
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      unsub?.();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [adapter]);

  const resolvedTheme = useMemo(
    () =>
      resolveTheme({
        theme: data.settings.theme,
        prefersDark,
        autoNightEnabled: data.settings.autoNightEnabled,
        autoNightHour: data.settings.autoNightHour,
        currentHour,
      }),
    [data.settings.theme, data.settings.autoNightEnabled, data.settings.autoNightHour, prefersDark, currentHour],
  );

  useEffect(() => {
    if (!dataLoaded || typeof document === "undefined") return;
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.lowPower = data.settings.lowPowerMode ? "true" : "false";
    try {
      localStorage.setItem(
        THEME_PREF_KEY,
        JSON.stringify({
          theme: data.settings.theme,
          autoNightEnabled: data.settings.autoNightEnabled ?? false,
          autoNightHour: data.settings.autoNightHour ?? 22,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [dataLoaded, resolvedTheme, data.settings.theme, data.settings.autoNightEnabled, data.settings.autoNightHour, data.settings.lowPowerMode]);

  const commit = useCallback(
    (next: AppData) => {
      const stamped = trackChangesAndTombstones(ref.current, next);
      ref.current = stamped;
      setData(stamped);
      void Promise.resolve(adapter.save(stamped)).then((ok) => {
        if (!ok) {
          setNotice("Changes could not be saved in this browser (storage may be full or blocked).");
        }
      });
    },
    [adapter],
  );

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
      ready: today !== "" && dataLoaded,
      today,
      data,
      resolvedTheme,
      syncState,
      authUser,
      authReady,
      signOut,
      refreshAuthUser,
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
        void Promise.resolve(adapter.clear());
        commit(D.emptyData());
      },
    }),
    [data, dataLoaded, today, resolvedTheme, syncState, authUser, authReady, signOut, refreshAuthUser, lastBump, undoLastBump, run, toggleTask, commit, adapter],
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
      <MigrationModal
        open={migrationOpen}
        busy={migrationBusy}
        onMerge={handleMigrationMerge}
        onStartFresh={handleMigrationStartFresh}
        onNotNow={handleMigrationNotNow}
      />
    </Ctx.Provider>
  );
}
