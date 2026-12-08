"use client";
import { FormEvent, useState } from "react";
import { ExamTimeline } from "@/components/ExamTimeline";
import { useStore } from "@/components/StoreProvider";
import { TopicList } from "@/components/TopicList";
import { Button, Card, Chip, EXAM_COLOR_META, PageHeader, ProgressRing } from "@/components/ui";
import { formatLong } from "@/lib/date";
import { examReadiness } from "@/lib/exams";
import { ExamColor } from "@/lib/types";

const COLORS: ExamColor[] = ["sage", "peach", "mist", "butter", "lilac"];
const input = "w-full rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm";

export default function ExamsPage() {
  const { data, today, addExam, deleteExam } = useStore();
  const [adding, setAdding] = useState(false);
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [color, setColor] = useState<ExamColor>("peach");
  const [weight, setWeight] = useState<1 | 2 | 3>(2);
  const [error, setError] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const err = addExam({ subject, date: date || today, time: time || undefined, color, weight });
    if (err) return setError(err);
    setSubject("");
    setTime("");
    setAdding(false);
    setError("");
  }

  return (
    <>
      <PageHeader
        eyebrow="Exam week timeline"
        title="Exams & syllabus"
        subtitle="See what's coming up and break each subject into calm, bite-sized topics."
        action={
          <Button variant="primary" onClick={() => setAdding((a) => !a)}>
            {adding ? "Close" : "+ Add exam"}
          </Button>
        }
      />

      <div className="space-y-5">
        {adding && (
          <Card>
            <h2 className="mb-3 text-lg font-semibold">Add an exam</h2>
            <form onSubmit={submit} className="space-y-3" noValidate>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="exam-subject" className="mb-1 block text-sm font-medium">
                    Subject
                  </label>
                  <input
                    id="exam-subject"
                    autoFocus
                    className={input}
                    maxLength={30}
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      setError("");
                    }}
                    placeholder="e.g. Maths"
                  />
                </div>
                <div>
                  <label htmlFor="exam-date" className="mb-1 block text-sm font-medium">
                    Exam date
                  </label>
                  <input
                    id="exam-date"
                    type="date"
                    className={input}
                    value={date || today}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="exam-time" className="mb-1 block text-sm font-medium">
                    Time <span className="font-normal text-ink-soft">(optional)</span>
                  </label>
                  <input
                    id="exam-time"
                    type="time"
                    className={input}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-sm font-medium">Color</span>
                  <div className="flex flex-wrap gap-2">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className={`min-h-[40px] rounded-full px-3.5 text-xs font-medium ${EXAM_COLOR_META[c].chip} ${
                          color === c ? "ring-2 ring-sage-600" : ""
                        }`}
                      >
                        {EXAM_COLOR_META[c].label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-1 block text-sm font-medium">Difficulty / Weight</span>
                  <div className="flex gap-2">
                    {([1, 2, 3] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setWeight(w)}
                        className={`min-h-[40px] flex-1 rounded-2xl border px-3 text-xs font-medium ${
                          weight === w
                            ? "border-transparent bg-sage-100 text-sage-700 ring-2 ring-sage-400"
                            : "border-sage-200 bg-surface text-ink-soft"
                        }`}
                      >
                        {w === 1 ? "Light" : w === 2 ? "Standard" : "Heavy"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-peach-100 px-3 py-2 text-sm text-peach-700">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" variant="primary">
                  Save exam
                </Button>
                <Button variant="ghost" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card>
          <h2 className="mb-4 text-lg font-semibold">Timeline</h2>
          <ExamTimeline />
        </Card>

        {data.exams.map((exam) => {
          const readiness = examReadiness(exam);
          return (
            <Card key={exam.id}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ProgressRing percent={readiness.percent} size={76} />
                  <div>
                    <Chip className={EXAM_COLOR_META[exam.color].chip}>{exam.subject}</Chip>
                    <p className="mt-1 font-semibold">{formatLong(exam.date)}</p>
                    <p className="text-sm text-ink-soft">
                      {readiness.doneCount} of {readiness.totalCount} topics revised · {readiness.label}
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => deleteExam(exam.id)}>
                  Remove exam
                </Button>
              </div>
              <TopicList exam={exam} />
            </Card>
          );
        })}
      </div>
    </>
  );
}
