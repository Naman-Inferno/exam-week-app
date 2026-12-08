"use client";
import { FormEvent, useState } from "react";
import { PriorityLevel, Task } from "@/lib/types";
import { Button, PRIORITY_META } from "./ui";
import { useStore } from "./StoreProvider";

const LEVELS: PriorityLevel[] = ["high", "medium", "low"];
const input =
  "w-full rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm placeholder:text-ink-soft/60";

export function TaskForm({ date, task, onDone }: { date: string; task?: Task; onDone: () => void }) {
  const { data, addTask, updateTask } = useStore();
  const [title, setTitle] = useState(task?.title ?? "");
  const [subject, setSubject] = useState(task?.subject ?? "");
  const [examId, setExamId] = useState(task?.examId ?? "");
  const [topicId, setTopicId] = useState(task?.topicId ?? "");
  const [priority, setPriority] = useState<PriorityLevel>(task?.priority ?? "medium");
  const [error, setError] = useState("");

  const selectedExam = data.exams.find((e) => e.id === examId);

  function handleExamChange(nextExamId: string) {
    setExamId(nextExamId);
    setTopicId("");
    const ex = data.exams.find((e) => e.id === nextExamId);
    if (ex) setSubject(ex.subject);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      title,
      subject,
      priority,
      examId: examId || undefined,
      topicId: topicId || undefined,
    };
    const err = task ? updateTask(task.id, payload) : addTask({ ...payload, date });
    if (err) return setError(err);
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl bg-sage-50 p-4" noValidate>
      <div>
        <label htmlFor="task-title" className="mb-1 block text-sm font-medium">
          What matters most?
        </label>
        <input
          id="task-title"
          autoFocus
          className={input}
          value={title}
          maxLength={80}
          placeholder="e.g. Revise Unit 3 notes"
          onChange={(e) => {
            setTitle(e.target.value);
            setError("");
          }}
          aria-invalid={!!error}
          aria-describedby={error ? "task-error" : undefined}
        />
      </div>

      {data.exams.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="task-exam" className="mb-1 block text-sm font-medium">
              Link to exam <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <select
              id="task-exam"
              className={input}
              value={examId}
              onChange={(e) => handleExamChange(e.target.value)}
            >
              <option value="">General / no exam</option>
              {data.exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.subject} ({ex.date})
                </option>
              ))}
            </select>
          </div>
          {selectedExam && selectedExam.topics.length > 0 && (
            <div>
              <label htmlFor="task-topic" className="mb-1 block text-sm font-medium">
                Syllabus topic <span className="font-normal text-ink-soft">(optional)</span>
              </label>
              <select
                id="task-topic"
                className={input}
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
              >
                <option value="">Any topic</option>
                {selectedExam.topics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="task-subject" className="mb-1 block text-sm font-medium">
            Subject <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input
            id="task-subject"
            className={input}
            value={subject}
            maxLength={30}
            placeholder="e.g. Maths"
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>
        <div>
          <span id="prio-label" className="mb-1 block text-sm font-medium">
            Priority
          </span>
          <div role="radiogroup" aria-labelledby="prio-label" className="flex gap-2">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={priority === l}
                onClick={() => setPriority(l)}
                className={`min-h-[44px] flex-1 rounded-2xl border px-3 py-2 text-sm font-medium transition-colors ${
                  priority === l
                    ? `${PRIORITY_META[l].cls} border-transparent ring-2 ring-sage-400`
                    : "border-sage-200 bg-surface text-ink-soft"
                }`}
              >
                {PRIORITY_META[l].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p id="task-error" role="alert" className="rounded-xl bg-peach-100 px-3 py-2 text-sm text-peach-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          {task ? "Save changes" : "Add priority"}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
