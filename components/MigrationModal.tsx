"use client";
import { Button } from "./ui";

export function MigrationModal({
  open,
  busy,
  onMerge,
  onStartFresh,
  onNotNow,
}: {
  open: boolean;
  busy: boolean;
  onMerge: () => void;
  onStartFresh: () => void;
  onNotNow: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="migration-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-outline-variant bg-surface p-6 shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-widest text-peach-700">Welcome back</p>
        <h2 id="migration-title" className="mt-1 font-display text-xl font-bold">
          Move your plan from this device to your account?
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          You already have tasks, exams, or routine progress saved on this device. Choose how to combine them with your account. We&apos;ll keep a local backup until sync finishes.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <Button variant="primary" disabled={busy} onClick={onMerge}>
            {busy ? "Syncing…" : "Merge with my account (Recommended)"}
          </Button>
          <Button variant="soft" disabled={busy} onClick={onStartFresh}>
            Start fresh from my account
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onNotNow}>
            Not now (keep on this device)
          </Button>
        </div>
      </div>
    </div>
  );
}
