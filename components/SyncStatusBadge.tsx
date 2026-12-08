"use client";
import { StorageAdapterState } from "@/lib/storage";

const LABELS: Record<StorageAdapterState["status"], { text: string; cls: string }> = {
  local: { text: "Saved on this device", cls: "bg-sage-50 text-ink-soft" },
  syncing: { text: "Syncing…", cls: "bg-mist-100 text-mist-700" },
  synced: { text: "Backed up", cls: "bg-sage-100 text-sage-700" },
  offline: { text: "Offline — saved on this device", cls: "bg-butter-100 text-butter-700" },
  error: { text: "Saved on this device", cls: "bg-butter-100 text-butter-700" },
};

export function SyncStatusBadge({ state, signedIn }: { state: StorageAdapterState; signedIn: boolean }) {
  const effective = !signedIn ? LABELS.local : LABELS[state.status] ?? LABELS.local;
  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${effective.cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-75" aria-hidden="true" />
      {effective.text}
    </span>
  );
}
