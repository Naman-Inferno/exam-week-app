"use client";
import { FormEvent, useState } from "react";
import { PriorityLevel, Task } from "@/lib/types";
import { Button, PRIORITY_META } from "./ui";
import { useStore } from "./StoreProvider";

const LEVELS: PriorityLevel[] = ["high", "medium", "low"];
const input = "w-full rounded-2xl border border-sage-200 bg-white px-4 py-2.5 text-sm placeholder:text-ink-soft/60";

export function TaskForm({ date, task, onDone }: { date: string; task?: Task; onDone: () => void }) {
  const { addTask, updateTask } = useStore();
  const [title, setTitle] = useState(task?.title ?? "");
  const [subject, setSubject] = useState(task?.subject ?? "");
  const [priority, setPriority] = useState<PriorityLevel>(task?.priority ?? "medium");
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const err = task ? updateTask(task.id, { title, subject, priority }) : addTask({ title, subject, priority, date });
    if (err) return setError(err);
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl bg-sage-50 p-4" noValidate>
      <div>
        <label htmlFor="task-title" className="mb-1 block text-sm font-medium">What matters most?</label>
        <input id="task-title" autoFocus className={input} value={title} maxLength={80} placeholder="e.g. Revise Unit 3 notes"
          onChange={(e) => { setTitle(e.target.value); setError(""); }} aria-invalid={!!error} aria-describedby={error ? "task-error" : undefined} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="task-subject" className="mb-1 block text-sm font-medium">Subject <span className="font-normal text-ink-soft">(optional)</span></label>
          <input id="task-subject" className={input} value={subject} maxLength={30} placeholder="e.g. Maths" onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div>
          <span id="prio-label" className="mb-1 block text-sm font-medium">Priority</span>
          <div role="radiogroup" aria-labelledby="prio-label" className="flex gap-2">
            {LEVELS.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={priority === l} onClick={() => setPriority(l)}
                className={`flex-1 rounded-2xl border px-3 py-2 text-sm font-medium transition-colors ${priority === l ? `${PRIORITY_META[l].cls} border-transparent ring-2 ring-sage-400` : "border-sage-200 bg-white text-ink-soft"}`}>
                {PRIORITY_META[l].label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {error && <p id="task-error" role="alert" className="rounded-xl bg-peach-100 px-3 py-2 text-sm text-peach-700">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="primary">{task ? "Save changes" : "Add priority"}</Button>
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
