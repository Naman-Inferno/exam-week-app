"use client";
import { useState } from "react";
import { evaluateNudges } from "@/lib/nudges";
import { useStore } from "./StoreProvider";

export function NudgesBar() {
  const { data, today } = useStore();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const nudges = evaluateNudges(data, today, hhmm).filter((n) => !dismissed.includes(n.id));

  if (nudges.length === 0) return null;

  const toneCls = {
    butter: "bg-butter-100 text-butter-700",
    mist: "bg-mist-100 text-mist-700",
    peach: "bg-peach-100 text-peach-700",
  };

  return (
    <div className="mb-5 space-y-2" aria-live="polite">
      {nudges.map((n) => (
        <div key={n.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm ${toneCls[n.tone]}`}>
          <div>
            <strong className="mr-1.5">{n.title}:</strong>
            <span>{n.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissed((d) => [...d, n.id])}
            className="min-h-[36px] rounded-full px-3 text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ))}
    </div>
  );
}
