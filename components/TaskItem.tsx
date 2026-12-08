"use client";
import { useState } from "react";
import { formatShort } from "@/lib/date";
import { Task } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { TaskForm } from "./TaskForm";
import { Button, Chip, EXAM_COLOR_META, PriorityChip } from "./ui";

export function TaskItem({ task, compact = false }: { task: Task; compact?: boolean }) {
  const { data, toggleTask, deleteTask } = useStore();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (editing) return <TaskForm date={task.date} task={task} onDone={() => setEditing(false)} />;

  const moved = task.moves.length > 0;
  const linkedExam = task.examId ? data.exams.find((e) => e.id === task.examId) : undefined;
  const linkedTopic = linkedExam && task.topicId ? linkedExam.topics.find((t) => t.id === task.topicId) : undefined;
  const subjectCls = linkedExam ? EXAM_COLOR_META[linkedExam.color].chip : "bg-lilac-100 text-lilac-700";

  return (
    <li
      className={`rounded-2xl border p-3.5 transition-colors ${
        task.completed ? "border-sage-100 bg-sage-50" : "border-sage-100 bg-surface"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed}
          aria-label={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
          onClick={() => toggleTask(task.id)}
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm transition-colors ${
            task.completed
              ? "border-sage-600 bg-sage-600 text-on-primary"
              : "border-sage-400 bg-surface hover:bg-sage-100"
          }`}
        >
          {task.completed && "✓"}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`font-medium ${task.completed ? "text-ink-soft line-through" : ""}`}>{task.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <PriorityChip level={task.priority} />
            {task.subject && <Chip className={subjectCls}>{task.subject}</Chip>}
            {linkedTopic && <Chip className="bg-sage-50 text-ink-soft">{linkedTopic.title}</Chip>}
            {moved && <Chip className="bg-mist-100 text-mist-700">Planned for {formatShort(task.originalDate)}</Chip>}
          </div>
        </div>
        {!compact && !confirming && (
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label={`Edit "${task.title}"`}>
              Edit
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(true)} aria-label={`Delete "${task.title}"`}>
              Delete
            </Button>
          </div>
        )}
      </div>
      {confirming && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-peach-100 px-3 py-2 text-sm text-peach-700">
          <span className="mr-auto">Delete this task for good?</span>
          <Button size="sm" variant="danger" onClick={() => deleteTask(task.id)}>
            Yes, delete
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
        </div>
      )}
    </li>
  );
}
