"use client";
import { FormEvent, useState } from "react";
import { formatShort } from "@/lib/date";
import { PrioritySuggestion, spacedRevisionSuggestions } from "@/lib/planner";
import { Exam, TopicStatus } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { Button, TOPIC_STATUS_META } from "./ui";

const STATUSES: TopicStatus[] = ["not_started", "learning", "revised", "confident"];

export function TopicList({ exam }: { exam: Exam }) {
  const { data, today, addTopic, updateTopicStatus, deleteTopic, acceptSuggestion } = useStore();
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [srSuggestions, setSrSuggestions] = useState<PrioritySuggestion[]>([]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const err = addTopic(exam.id, title);
    if (err) return setError(err);
    setTitle("");
    setError("");
  }

  function handleStatusChange(topicId: string, nextStatus: TopicStatus) {
    updateTopicStatus(exam.id, topicId, nextStatus);
    if (nextStatus === "learning" || nextStatus === "revised") {
      const next = spacedRevisionSuggestions(data, exam.id, topicId, today);
      setSrSuggestions(next);
    } else {
      setSrSuggestions([]);
    }
  }

  function scheduleAllSr() {
    for (const s of srSuggestions) acceptSuggestion(s);
    setSrSuggestions([]);
  }

  return (
    <div className="mt-4 space-y-3 border-t border-sage-100 pt-4">
      <h3 className="text-sm font-semibold">Syllabus topics ({exam.topics.length})</h3>
      {exam.topics.length === 0 ? (
        <p className="text-sm text-ink-soft">Break the syllabus into small topics so you can see steady progress.</p>
      ) : (
        <ul className="space-y-2">
          {exam.topics.map((t) => {
            const meta = TOPIC_STATUS_META[t.status];
            return (
              <li
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sage-50 px-3.5 py-2.5"
              >
                <span className="min-w-0 flex-1 text-sm font-medium">{t.title}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${t.id}`}>
                    Status for {t.title}
                  </label>
                  <select
                    id={`status-${t.id}`}
                    value={t.status}
                    onChange={(e) => handleStatusChange(t.id, e.target.value as TopicStatus)}
                    className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-medium ${meta.cls}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {TOPIC_STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteTopic(exam.id, t.id)}
                    aria-label={`Remove topic ${t.title}`}
                    className="min-h-[36px] rounded-full px-2.5 text-xs text-ink-soft hover:bg-peach-100 hover:text-peach-700"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {srSuggestions.length > 0 && (
        <div className="rounded-2xl border border-sage-200 bg-mist-100/60 p-3.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-mist-700">Schedule spaced revision?</p>
              <p className="text-xs text-ink-soft">
                Quick reviews on {srSuggestions.map((s) => formatShort(s.date)).join(", ")} (before your exam).
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="primary" onClick={scheduleAllSr}>
                Schedule ({srSuggestions.length})
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSrSuggestions([])}>
                No thanks
              </Button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="flex flex-wrap gap-2" noValidate>
        <label htmlFor={`add-topic-${exam.id}`} className="sr-only">
          New topic for {exam.subject}
        </label>
        <input
          id={`add-topic-${exam.id}`}
          value={title}
          maxLength={80}
          onChange={(e) => {
            setTitle(e.target.value);
            setError("");
          }}
          placeholder="Add a syllabus topic (e.g. Unit 3: Eigenvalues)"
          className="min-h-[44px] flex-1 rounded-2xl border border-sage-200 bg-surface px-4 py-2 text-sm"
        />
        <Button type="submit" size="sm" variant="soft">
          + Add topic
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-xs text-peach-700">
          {error}
        </p>
      )}
    </div>
  );
}
