"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { tasksOn } from "@/lib/data";
import { computeRemainingSeconds, studyMinutesOn } from "@/lib/focus";
import { useStore } from "./StoreProvider";
import { Button, Chip } from "./ui";

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.2);
  } catch {
    // ignore audio errors when blocked
  }
}

export function FocusTimer() {
  const { data, today, logFocusSession } = useStore();
  const focusMins = data.settings.focusMinutes;
  const breakMins = data.settings.breakMinutes;
  const todayTasks = tasksOn(data, today).filter((t) => !t.completed);

  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(focusMins * 60);
  const [doneNotice, setDoneNotice] = useState("");

  const startedAtMsRef = useRef<number | null>(null);
  const pausedElapsedRef = useRef(0);
  const sessionStartIsoRef = useRef<string | null>(null);

  const durationMins = mode === "focus" ? focusMins : breakMins;

  useEffect(() => {
    if (!running) {
      setRemaining(durationMins * 60 - Math.floor(pausedElapsedRef.current / 1000));
    }
  }, [durationMins, running]);

  const finishSession = useCallback(
    (elapsedMinutes: number) => {
      setRunning(false);
      startedAtMsRef.current = null;
      pausedElapsedRef.current = 0;
      if (data.settings.soundEnabled) playGentleChime();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate([150, 80, 150]);
        } catch {
          // ignore
        }
      }

      if (mode === "focus" && elapsedMinutes >= 1) {
        const task = data.tasks.find((t) => t.id === selectedTaskId);
        logFocusSession({
          taskId: task?.id,
          examId: task?.examId,
          subject: task?.subject || "General",
          startedAt: sessionStartIsoRef.current ?? new Date().toISOString(),
          endedAt: new Date().toISOString(),
          durationMinutes: elapsedMinutes,
        });
        setDoneNotice(`Logged ${elapsedMinutes} min of calm focus.`);
        setMode("break");
      } else {
        setDoneNotice("Break finished. Ready when you are.");
        setMode("focus");
      }
    },
    [data.settings.soundEnabled, data.tasks, logFocusSession, mode, selectedTaskId],
  );

  useEffect(() => {
    if (!running || startedAtMsRef.current === null) return;
    const tick = () => {
      if (startedAtMsRef.current === null) return;
      const rem = computeRemainingSeconds(startedAtMsRef.current, pausedElapsedRef.current, durationMins, Date.now());
      setRemaining(rem);
      if (rem <= 0) {
        finishSession(durationMins);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [running, durationMins, finishSession]);

  function start() {
    setDoneNotice("");
    if (!sessionStartIsoRef.current) sessionStartIsoRef.current = new Date().toISOString();
    startedAtMsRef.current = Date.now();
    setRunning(true);
  }

  function pause() {
    if (startedAtMsRef.current !== null) {
      pausedElapsedRef.current += Date.now() - startedAtMsRef.current;
      startedAtMsRef.current = null;
    }
    setRunning(false);
  }

  function reset() {
    startedAtMsRef.current = null;
    pausedElapsedRef.current = 0;
    sessionStartIsoRef.current = null;
    setRunning(false);
    setRemaining(durationMins * 60);
  }

  function logEarly() {
    const totalElapsedMs =
      pausedElapsedRef.current + (startedAtMsRef.current !== null ? Date.now() - startedAtMsRef.current : 0);
    const mins = Math.max(1, Math.round(totalElapsedMs / 60_000));
    finishSession(mins);
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const loggedToday = studyMinutesOn(data, today);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Chip className={mode === "focus" ? "bg-sage-100 text-sage-700" : "bg-mist-100 text-mist-700"}>
            {mode === "focus" ? "Focus block" : "Gentle break"}
          </Chip>
          <span className="text-xs text-ink-soft">{loggedToday} min today</span>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => {
              reset();
              setMode("focus");
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${mode === "focus" ? "bg-sage-100 text-sage-700" : "text-ink-soft"}`}
          >
            {focusMins}m Focus
          </button>
          <button
            type="button"
            onClick={() => {
              reset();
              setMode("break");
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${mode === "break" ? "bg-mist-100 text-mist-700" : "text-ink-soft"}`}
          >
            {breakMins}m Break
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center rounded-2xl bg-sage-50 py-5">
        <p className="font-mono text-4xl font-bold tracking-tight" aria-live="off">
          {mm}:{ss}
        </p>
        {mode === "focus" && todayTasks.length > 0 && (
          <div className="mt-3 w-full max-w-xs px-4">
            <label htmlFor="focus-task" className="sr-only">
              Attach focus timer to a task
            </label>
            <select
              id="focus-task"
              value={selectedTaskId}
              disabled={running}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full rounded-xl border border-sage-200 bg-surface px-3 py-1.5 text-xs"
            >
              <option value="">General study (no task linked)</option>
              {todayTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} {t.subject ? `(${t.subject})` : ""}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {!running ? (
            <Button size="sm" variant="primary" onClick={start}>
              {pausedElapsedRef.current > 0 ? "Resume" : "Start"}
            </Button>
          ) : (
            <Button size="sm" variant="soft" onClick={pause}>
              Pause
            </Button>
          )}
          {(running || pausedElapsedRef.current > 0) && mode === "focus" && (
            <Button size="sm" variant="soft" onClick={logEarly}>
              Finish & log
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={reset}>
            Reset
          </Button>
        </div>
      </div>

      {doneNotice && (
        <p role="status" className="rounded-xl bg-sage-100 px-3 py-2 text-xs text-sage-700">
          {doneNotice}
        </p>
      )}
    </div>
  );
}
