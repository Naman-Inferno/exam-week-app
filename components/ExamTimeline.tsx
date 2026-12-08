"use client";
import { formatShort } from "@/lib/date";
import { upcomingExams } from "@/lib/exams";
import { useStore } from "./StoreProvider";
import { Chip, EXAM_COLOR_META, EmptyState, LinkButton, ProgressBar } from "./ui";

function daysText(daysLeft: number): string {
  if (daysLeft < 0) return `${Math.abs(daysLeft)}d ago`;
  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "Tomorrow";
  return `In ${daysLeft} days`;
}

export function ExamTimeline({ compact = false }: { compact?: boolean }) {
  const { data, today } = useStore();
  const items = upcomingExams(data, today);

  if (items.length === 0) {
    return (
      <EmptyState
        emoji="📚"
        title="No exams added yet"
        text="Add your exam dates so we can help you pace your revision calmly."
        action={
          compact ? (
            <LinkButton href="/exams" variant="primary">
              Add an exam
            </LinkButton>
          ) : undefined
        }
      />
    );
  }

  const visible = compact ? items.slice(0, 3) : items;

  return (
    <div className={compact ? "grid gap-3 sm:grid-cols-3" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
      {visible.map(({ exam, daysLeft, readiness }) => {
        const meta = EXAM_COLOR_META[exam.color];
        return (
          <div
            key={exam.id}
            className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${meta.border} bg-surface`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <Chip className={meta.chip}>{exam.subject}</Chip>
                <span className="text-xs font-semibold text-ink-soft">{daysText(daysLeft)}</span>
              </div>
              <p className="mt-2 text-sm text-ink-soft">
                {formatShort(exam.date)}
                {exam.time ? ` · ${exam.time}` : ""}
              </p>
              <p className="mt-0.5 text-xs text-ink-soft">
                Weight: {"●".repeat(exam.weight)}
                {"○".repeat(3 - exam.weight)}
              </p>
            </div>
            <div className="mt-3">
              <ProgressBar label={readiness.label} value={readiness.doneCount} max={readiness.totalCount} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
