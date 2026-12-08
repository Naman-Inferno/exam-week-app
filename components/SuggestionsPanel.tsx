"use client";
import { useState } from "react";
import { PrioritySuggestion, suggestPriorities } from "@/lib/planner";
import { useStore } from "./StoreProvider";
import { Button, Chip, PriorityChip } from "./ui";

export function SuggestionsPanel() {
  const { data, today, acceptSuggestion, dismissSuggestion } = useStore();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const suggestions = suggestPriorities(data, today);

  if (suggestions.length === 0) return null;

  function acceptAll() {
    for (const s of suggestions) {
      const err = acceptSuggestion(s);
      if (err) {
        setError(err);
        break;
      }
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-sage-200 bg-sage-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Need help choosing what to study?</p>
          <p className="text-xs text-ink-soft">
            We can suggest {suggestions.length} calm {suggestions.length === 1 ? "priority" : "priorities"} based on your
            upcoming exams.
          </p>
        </div>
        <Button size="sm" variant="soft" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Hide suggestions" : "✨ Suggest my priorities"}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-3">
          <ul className="space-y-2">
            {suggestions.map((s: PrioritySuggestion) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-3 shadow-xs ring-1 ring-sage-100"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-sm">{s.title}</span>
                    <PriorityChip level={s.priority} />
                    {s.subject && <Chip className="bg-lilac-100 text-lilac-700">{s.subject}</Chip>}
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">{s.reason}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      const err = acceptSuggestion(s);
                      if (err) setError(err);
                    }}
                  >
                    Add
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => dismissSuggestion(s.key)}>
                    Dismiss
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {suggestions.length > 1 && (
            <div className="flex justify-end">
              <Button size="sm" variant="primary" onClick={acceptAll}>
                Accept all ({suggestions.length})
              </Button>
            </div>
          )}
          {error && (
            <p role="alert" className="text-xs text-peach-700">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
