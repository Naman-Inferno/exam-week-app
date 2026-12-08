"use client";
import { useEffect, useState } from "react";
import { tasksOn } from "@/lib/data";
import { useStore } from "./StoreProvider";
import { Button } from "./ui";

export function OverwhelmedModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, today, toggleTask, moveRestToTomorrow } = useStore();
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [breathing, setBreathing] = useState(false);
  const [checks, setChecks] = useState({ water: false, stretch: false, snack: false });
  const [movedMsg, setMovedMsg] = useState("");

  useEffect(() => {
    if (!open || !breathing) return;
    if (secondsLeft <= 0) {
      setBreathing(false);
      return;
    }
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [open, breathing, secondsLeft]);

  if (!open) return null;

  const incomplete = tasksOn(data, today).filter((t) => !t.completed);
  const oneTask = incomplete[0];
  const restCount = Math.max(0, incomplete.length - 1);
  const phase = (60 - secondsLeft) % 12 < 4 ? "Breathe in slowly…" : (60 - secondsLeft) % 12 < 8 ? "Hold gently…" : "Breathe out…";

  function moveRest() {
    const res = moveRestToTomorrow(oneTask?.id);
    if (res.movedCount > 0) {
      setMovedMsg(`Moved ${res.movedCount} ${res.movedCount === 1 ? "task" : "tasks"} to tomorrow. Just focus on this one.`);
    } else if (res.skippedCount > 0) {
      setMovedMsg("Tomorrow is already full, so we kept them safe in Catch-up.");
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="overwhelmed-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/40 p-4"
    >
      <div className="w-full max-w-lg space-y-5 rounded-3xl bg-cream p-6 shadow-xl ring-1 ring-sage-200">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-peach-700">Pause &amp; reset</p>
            <h2 id="overwhelmed-title" className="mt-1 text-2xl font-bold">
              You&apos;re okay. One thing at a time.
            </h2>
          </div>
          <Button size="sm" variant="ghost" onClick={onClose} aria-label="Close overwhelmed mode">
            Close
          </Button>
        </div>

        {/* 60-second breathing */}
        <div className="rounded-2xl bg-mist-100/70 p-4 text-center">
          <p className="text-sm font-semibold text-mist-700">
            {breathing ? phase : "60-second breathing reset"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold">{secondsLeft}s</p>
          <div className="mt-3 flex justify-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                if (secondsLeft === 0) setSecondsLeft(60);
                setBreathing((b) => !b);
              }}
            >
              {breathing ? "Pause" : secondsLeft === 60 ? "Start breathing" : "Resume"}
            </Button>
            {secondsLeft < 60 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setBreathing(false);
                  setSecondsLeft(60);
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Short reset checklist */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Quick body reset</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["water", "💧 Sip water"],
                ["stretch", "🙆 Stretch"],
                ["snack", "🍌 Small snack"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={checks[k]}
                onClick={() => setChecks((c) => ({ ...c, [k]: !c[k] }))}
                className={`min-h-[44px] rounded-2xl border px-2 py-2 text-xs font-medium transition-colors ${
                  checks[k] ? "border-transparent bg-sage-100 text-sage-700" : "border-sage-200 bg-surface text-ink-soft"
                }`}
              >
                {checks[k] ? `✓ ${label}` : label}
              </button>
            ))}
          </div>
        </div>

        {/* Single next task */}
        <div className="rounded-2xl bg-surface p-4 ring-1 ring-sage-100">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Only one thing right now</p>
          {oneTask ? (
            <div className="mt-2 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{oneTask.title}</p>
                {oneTask.subject && <p className="text-xs text-ink-soft">{oneTask.subject}</p>}
              </div>
              <Button size="sm" variant="primary" onClick={() => toggleTask(oneTask.id)}>
                Mark done
              </Button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">Nothing left on your list today. Rest is productive too.</p>
          )}
        </div>

        {restCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-peach-100/70 p-3.5 text-sm">
            <span>
              Want to move the other {restCount} {restCount === 1 ? "task" : "tasks"} to tomorrow?
            </span>
            <Button size="sm" variant="soft" onClick={moveRest}>
              Move rest to tomorrow
            </Button>
          </div>
        )}
        {movedMsg && (
          <p role="status" className="text-sm font-medium text-sage-700">
            {movedMsg}
          </p>
        )}
      </div>
    </div>
  );
}
