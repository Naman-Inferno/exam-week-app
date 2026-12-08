"use client";
import { useState } from "react";
import { addDays, formatShort } from "@/lib/date";
import { Task } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { Button, Chip, PriorityChip } from "./ui";

/** `overdue` tasks can be carried to today; both kinds can go to tomorrow or a chosen day. */
export function CatchUpItem({ task, overdue }: { task: Task; overdue: boolean }) {
  const { today, rescheduleTask, deleteTask } = useStore();
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState(addDays(today, 1));
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  const move = (to: string) => setError(rescheduleTask(task.id, to) ?? "");

  return (
    <li className="rounded-2xl border border-sage-100 bg-surface p-4">
      <p className="font-medium">{task.title}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <PriorityChip level={task.priority} />
        {task.subject && <Chip className="bg-lilac-100 text-lilac-700">{task.subject}</Chip>}
        <Chip className="bg-mist-100 text-mist-700">Originally {formatShort(task.originalDate)}</Chip>
        {task.moves.length > 0 && <Chip className="bg-butter-100 text-butter-700">Moved {task.moves.length}×</Chip>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {overdue && <Button size="sm" variant="primary" onClick={() => move(today)}>Carry to today</Button>}
        <Button size="sm" variant="soft" onClick={() => move(addDays(today, 1))}>Move to tomorrow</Button>
        <Button size="sm" variant="soft" aria-expanded={picking} onClick={() => setPicking((p) => !p)}>Pick a day</Button>
        <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>Let it go</Button>
      </div>
      {picking && (
        <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-sage-50 p-3">
          <div>
            <label htmlFor={`d-${task.id}`} className="mb-1 block text-xs font-medium">New day</label>
            <input id={`d-${task.id}`} type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-sage-200 bg-surface px-3 py-1.5 text-sm" />
          </div>
          <Button size="sm" variant="primary" disabled={!date || date < today} onClick={() => move(date)}>Reschedule</Button>
        </div>
      )}
      {confirming && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-peach-100 px-3 py-2 text-sm text-peach-700">
          <span className="mr-auto">Remove this task? It is okay to let some things go.</span>
          <Button size="sm" variant="danger" onClick={() => deleteTask(task.id)}>Remove</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl bg-peach-100 px-3 py-2 text-sm text-peach-700">{error}</p>}
    </li>
  );
}
