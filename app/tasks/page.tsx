"use client";
import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { SuggestionsPanel } from "@/components/SuggestionsPanel";
import { TaskForm } from "@/components/TaskForm";
import { TaskItem } from "@/components/TaskItem";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { tasksOn } from "@/lib/data";
import { addDays, formatLong } from "@/lib/date";

export default function TasksPage() {
  const { data, today, dailyLimit } = useStore();
  const [date, setDate] = useState(today);
  const [adding, setAdding] = useState(false);
  const tasks = tasksOn(data, date);
  const full = tasks.length >= dailyLimit;
  const label =
    date === today
      ? "Today"
      : date === addDays(today, 1)
        ? "Tomorrow"
        : date < today
          ? "Earlier day"
          : "Planned day";
  const go = (n: number) => {
    setDate(addDays(date, n));
    setAdding(false);
  };

  return (
    <>
      <PageHeader
        eyebrow="Priority checklist"
        title={`Your top ${dailyLimit}`}
        subtitle="Pick the few things that matter most. A short list is a realistic list."
      />
      <Card>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="soft" onClick={() => go(-1)} aria-label="Previous day">
              ←
            </Button>
            <div className="min-w-44 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-peach-700">{label}</p>
              <p className="font-semibold">{formatLong(date)}</p>
            </div>
            <Button size="sm" variant="soft" onClick={() => go(1)} aria-label="Next day">
              →
            </Button>
            {date !== today && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDate(today);
                  setAdding(false);
                }}
              >
                Back to today
              </Button>
            )}
          </div>
          <span className="rounded-full bg-sage-100 px-3 py-1 text-sm font-medium text-sage-700">
            {tasks.length} of {dailyLimit} priorities
          </span>
        </div>

        {tasks.length === 0 && !adding && (
          <EmptyState
            emoji="📝"
            title="No priorities yet"
            text="Start with the one thing that matters most for this day."
            action={
              <Button variant="primary" onClick={() => setAdding(true)}>
                Add your first priority
              </Button>
            }
          />
        )}
        {tasks.length > 0 && (
          <ul className="space-y-2.5">
            {tasks.map((t) => (
              <TaskItem key={t.id} task={t} />
            ))}
          </ul>
        )}

        <div className="mt-4">
          {adding ? (
            <TaskForm date={date} onDone={() => setAdding(false)} />
          ) : (
            tasks.length > 0 &&
            !full && (
              <Button variant="primary" onClick={() => setAdding(true)}>
                + Add priority
              </Button>
            )
          )}
          {full && !adding && (
            <p className="rounded-2xl bg-butter-100 px-4 py-3 text-sm text-butter-700">
              That&apos;s {dailyLimit} priorities. A manageable plan beats a packed one. Finish these, then add more tomorrow
              if needed.
            </p>
          )}
          {date === today && !full && <SuggestionsPanel />}
        </div>
      </Card>
    </>
  );
}
