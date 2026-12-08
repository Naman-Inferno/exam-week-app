"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as D from "@/lib/data";
import { todayISO } from "@/lib/date";
import { loadData, saveData } from "@/lib/storage";
import { AppData, PriorityLevel, RoutineKey } from "@/lib/types";

type Err = string | undefined;
interface Store {
  ready: boolean;
  today: string;
  data: AppData;
  addTask: (i: { title: string; subject: string; priority: PriorityLevel; date: string }) => Err;
  updateTask: (id: string, p: { title: string; subject: string; priority: PriorityLevel }) => Err;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  toggleRoutine: (date: string, key: RoutineKey) => void;
  rescheduleTask: (id: string, to: string) => Err;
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
  const ref = useRef(data);

  useEffect(() => {
    const { data: loaded, notice: n } = loadData();
    ref.current = loaded;
    setData(loaded);
    setNotice(n);
    setToday(todayISO());
    // Keep "today" correct if the tab stays open past midnight.
    const refresh = () => setToday(todayISO());
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  const commit = useCallback((next: AppData) => {
    ref.current = next;
    setData(next);
    if (!saveData(next)) setNotice("Changes could not be saved in this browser (storage may be full or blocked).");
  }, []);

  const run = useCallback((fn: (d: AppData) => D.Result): Err => {
    const r = fn(ref.current);
    if (!r.error) commit(r.data);
    return r.error;
  }, [commit]);

  const store = useMemo<Store>(() => ({
    ready: today !== "", today, data,
    addTask: (i) => run((d) => D.addTask(d, i)),
    updateTask: (id, p) => run((d) => D.updateTask(d, id, p)),
    deleteTask: (id) => void run((d) => D.deleteTask(d, id)),
    toggleTask: (id) => void run((d) => D.toggleTask(d, id)),
    toggleRoutine: (date, key) => void run((d) => D.toggleRoutine(d, date, key)),
    rescheduleTask: (id, to) => run((d) => D.rescheduleTask(d, id, to)),
    loadDemo: () => commit(D.demoData(todayISO())),
    clearAll: () => commit(D.emptyData()),
  }), [data, today, run, commit]);

  return (
    <Ctx.Provider value={store}>
      {notice && (
        <div role="alert" className="mx-auto mt-3 flex max-w-5xl items-center justify-between gap-3 rounded-2xl bg-butter-100 px-4 py-2.5 text-sm text-butter-700">
          <span>{notice}</span>
          <button className="font-semibold underline" onClick={() => setNotice(undefined)}>Dismiss</button>
        </div>
      )}
      {store.ready ? children : <div className="mx-auto max-w-5xl animate-pulse px-4 py-10 text-ink-soft">Loading your checklist…</div>}
    </Ctx.Provider>
  );
}
