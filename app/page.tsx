"use client";
import Link from "next/link";
import { RoutineAnchors } from "@/components/RoutineAnchors";
import { useStore } from "@/components/StoreProvider";
import { TaskItem } from "@/components/TaskItem";
import { Card, LinkButton, PageHeader, ProgressBar, ProgressRing } from "@/components/ui";
import { summary, tasksOn, unfinishedBefore } from "@/lib/data";
import { formatLong } from "@/lib/date";
import { MAX_TASKS_PER_DAY } from "@/lib/types";

export default function Dashboard() {
  const { data, today } = useStore();
  const tasks = tasksOn(data, today);
  const s = summary(data, today);
  const behind = unfinishedBefore(data, today).length;
  const empty = Array.from({ length: MAX_TASKS_PER_DAY - tasks.length });
  const message = s.percent === 100 ? "Everything is done. Rest well! 🌙" : s.percent >= 50 ? "Nice pace. Remember a break soon." : "One small step at a time.";

  return (
    <>
      <PageHeader eyebrow="Today" title={formatLong(today)} subtitle="Your calm overview for today." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Today&apos;s priorities</h2>
            <LinkButton href="/tasks" size="sm">Manage tasks</LinkButton>
          </div>
          <ul className="space-y-2.5">
            {tasks.map((t) => <TaskItem key={t.id} task={t} compact />)}
            {empty.map((_, i) => (
              <li key={i}>
                <Link href="/tasks" className="flex items-center gap-3 rounded-2xl border border-dashed border-sage-200 p-3.5 text-sm text-ink-soft transition-colors hover:bg-sage-50">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-dashed border-sage-200" aria-hidden>+</span>
                  Add priority {tasks.length + i + 1}
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col items-center text-center">
          <h2 className="mb-3 text-lg font-semibold">Daily progress</h2>
          <ProgressRing percent={s.percent} />
          <p className="mt-3 text-sm text-ink-soft">{message}</p>
          <div className="mt-4 w-full space-y-3 text-left">
            <ProgressBar label="Priority tasks" value={s.tasksDone} max={s.tasksTotal} />
            <ProgressBar label="Routine anchors" value={s.routineDone} max={s.routineTotal} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Routine anchors</h2>
            <LinkButton href="/routine" size="sm">Open tracker</LinkButton>
          </div>
          <RoutineAnchors />
        </Card>

        <Card className={behind > 0 ? "bg-peach-100/60" : ""}>
          <h2 className="text-lg font-semibold">Catch-up</h2>
          {behind > 0 ? (
            <>
              <p className="mt-1 text-sm text-ink-soft">{behind} unfinished {behind === 1 ? "task is" : "tasks are"} waiting. No pressure, so pick a new day for them.</p>
              <div className="mt-4"><LinkButton href="/catch-up" variant="primary">Review unfinished</LinkButton></div>
            </>
          ) : (
            <p className="mt-1 text-sm text-ink-soft">You&apos;re all caught up. Nothing is waiting from earlier days. ✨</p>
          )}
        </Card>
      </div>
    </>
  );
}
