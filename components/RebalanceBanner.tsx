"use client";
import { useState } from "react";
import { formatShort } from "@/lib/date";
import { rebalanceWeek } from "@/lib/planner";
import { useStore } from "./StoreProvider";
import { Button, Chip } from "./ui";

export function RebalanceBanner() {
  const { data, today, applyRebalance } = useStore();
  const [preview, setPreview] = useState(false);
  const plan = rebalanceWeek(data, today);

  if (plan.moves.length === 0) return null;

  return (
    <div className="rounded-3xl border border-sage-200 bg-sage-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Rebalance my week</h2>
          <p className="text-sm text-ink-soft">
            Spread {plan.moves.length} unfinished {plan.moves.length === 1 ? "task" : "tasks"} gently across days with
            open room. Nothing moves until you confirm.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="soft" onClick={() => setPreview((p) => !p)} aria-expanded={preview}>
            {preview ? "Hide plan" : "Preview plan"}
          </Button>
          <Button size="sm" variant="primary" onClick={() => applyRebalance(plan.moves)}>
            Rebalance ({plan.moves.length})
          </Button>
        </div>
      </div>

      {preview && (
        <ul className="mt-4 space-y-2">
          {plan.moves.map((m) => (
            <li key={m.taskId} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface px-3.5 py-2.5 text-sm">
              <span className="font-medium">{m.title}</span>
              <span className="flex items-center gap-2 text-xs text-ink-soft">
                {m.subject && <Chip className="bg-lilac-100 text-lilac-700">{m.subject}</Chip>}
                {formatShort(m.from)} → <strong className="text-sage-700">{formatShort(m.to)}</strong>
              </span>
            </li>
          ))}
          {plan.unplacedCount > 0 && (
            <li className="text-xs text-ink-soft">
              {plan.unplacedCount} {plan.unplacedCount === 1 ? "task" : "tasks"} couldn&apos;t fit in the next 7 days
              without exceeding your daily limit.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
