"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckInCard } from "@/components/CheckInCard";
import { FocusTimer } from "@/components/FocusTimer";
import { NudgesBar } from "@/components/NudgesBar";
import { OverwhelmedModal } from "@/components/OverwhelmedModal";
import { useStore } from "@/components/StoreProvider";
import { SuggestionsPanel } from "@/components/SuggestionsPanel";
import { TaskForm } from "@/components/TaskForm";
import { Button, EXAM_COLOR_META } from "@/components/ui";
import { routineOn, summary, tasksOn, unfinishedBefore } from "@/lib/data";
import { addDays, daysBetween, formatLong, fromISO } from "@/lib/date";
import { upcomingExams } from "@/lib/exams";
import { studyMinutesOn } from "@/lib/focus";
import { weeklySummary } from "@/lib/insights";

export default function Dashboard() {
  const { data, today, dailyLimit, toggleTask, toggleRoutine, updateRoutineDay } = useStore();
  const [overwhelmedOpen, setOverwhelmedOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState<string>("All");

  const tasks = tasksOn(data, today);
  const s = summary(data, today);
  const behind = unfinishedBefore(data, today).length;
  const openSlots = Math.max(0, dailyLimit - tasks.length);

  const nextExamInfo = upcomingExams(data, today).find((e) => e.daysLeft >= 0);
  const focusMinsToday = studyMinutesOn(data, today);
  const todaySessions = data.focusSessions.filter((sess) => sess.startedAt.slice(0, 10) === today);
  const todaySubjects = Array.from(new Set(tasks.map((t) => t.subject).filter(Boolean)));
  const filteredTasks = subjectFilter === "All" ? tasks : tasks.filter((t) => t.subject === subjectFilter);

  const routine = routineOn(data, today);
  const waterGoal = data.settings.waterGoal;
  const glasses = routine.waterGlasses ?? (routine.water ? waterGoal : 0);
  const mealsDoneCount = routine.mealsDetail
    ? [routine.mealsDetail.breakfast, routine.mealsDetail.lunch, routine.mealsDetail.dinner].filter(Boolean).length
    : routine.meals
      ? 2
      : 0;

  const weekly = weeklySummary(data, today);

  // Build 21-day Monday-aligned calendar starting from Monday of today's week
  const todayDate = fromISO(today);
  const dayOfWeek = (todayDate.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const weekStart = addDays(today, -dayOfWeek);
  const calendarDays = Array.from({ length: 21 }, (_, i) => addDays(weekStart, i));
  const examByDate = new Map(data.exams.map((e) => [e.date, e]));

  const ringRadius = 50;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - s.percent / 100);

  return (
    <div className="flex flex-col gap-5">
      {/* Top Greeting & Actions Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{formatLong(today)}</h1>
          <p className="text-sm text-ink-soft sm:text-base">
            One step at a time. You&apos;ve got room to breathe today.
          </p>
        </div>

        <div className="hidden flex-wrap items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => setCheckInOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-outline-variant/60 bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-low"
          >
            <span className="material-symbols-outlined text-[18px] text-sage-600" aria-hidden="true">
              mood
            </span>
            How are you feeling?
          </button>

          <button
            type="button"
            onClick={() => setOverwhelmedOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-peach-100 px-4 text-sm font-semibold text-peach-700 transition-opacity hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              spa
            </span>
            I&apos;m overwhelmed
          </button>

          <Link
            href="/review"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant/60 bg-surface text-ink transition-colors hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">bar_chart</span>
            <span className="sr-only">Weekly Review</span>
          </Link>
          <Link
            href="/settings"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant/60 bg-surface text-ink transition-colors hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">settings</span>
            <span className="sr-only">Settings</span>
          </Link>
        </div>
      </header>

      <NudgesBar />

      {/* Bento Grid */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* TOP-LEFT WIDE CARD: Today's gentle pace */}
        <section className="flex flex-col justify-between gap-5 rounded-3xl border border-outline-variant/50 bg-surface p-5 shadow-xs sm:p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Today&apos;s gentle pace</h2>
              <p className="text-sm text-ink-soft">Wellbeing counts just as much as study tasks</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-700">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                wb_twilight
              </span>
              {s.percent === 100 ? "Rest well" : "Steady day"}
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            {/* Progress Ring + Bars */}
            <div className="flex items-center gap-5 md:col-span-5">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32" role="img" aria-label={`${s.percent}% of today complete`}>
                <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r={ringRadius} fill="none" stroke="currentColor" strokeWidth="12" className="text-surface-container" />
                  <circle
                    cx="60"
                    cy="60"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="text-sage-600 transition-[stroke-dashoffset] duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-display text-2xl font-bold tabular-nums">{s.percent}%</span>
                  <span className="text-xs font-medium text-ink-soft">of today</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold">Tasks</span>
                    <span className="font-mono text-ink-soft tabular-nums">
                      {s.tasksDone} of {s.tasksTotal}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className="h-full rounded-full bg-sage-600 transition-[width] duration-500"
                      style={{ width: `${s.tasksTotal === 0 ? 0 : Math.round((s.tasksDone / s.tasksTotal) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold">Wellbeing</span>
                    <span className="font-mono text-ink-soft tabular-nums">
                      {s.routineDone} of {s.routineTotal}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className="h-full rounded-full bg-lilac-100 transition-[width] duration-500"
                      style={{ width: `${Math.round((s.routineDone / s.routineTotal) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Nested 2-col cards: Next exam + Focus today */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-7">
              <Link
                href="/exams"
                className="flex flex-col justify-between gap-2.5 rounded-2xl bg-surface-low p-4 transition-colors hover:bg-surface-container"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-peach-100 px-2.5 py-0.5 text-xs font-semibold text-peach-700">
                    Next exam
                  </span>
                  {nextExamInfo && (
                    <span className="font-mono text-xs text-ink-soft tabular-nums">
                      {daysBetween(today, nextExamInfo.exam.date) === 0
                        ? "Today"
                        : `${daysBetween(today, nextExamInfo.exam.date)}d left`}
                    </span>
                  )}
                </div>
                {nextExamInfo ? (
                  <>
                    <div>
                      <p className="font-display text-lg font-bold">{nextExamInfo.exam.subject}</p>
                      <p className="text-xs text-ink-soft">
                        {nextExamInfo.readiness.doneCount} of {nextExamInfo.readiness.totalCount} topics ready
                      </p>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-high">
                      <div
                        className="h-full rounded-full bg-peach-700"
                        style={{ width: `${nextExamInfo.readiness.percent}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-ink-soft">Add an exam date to see your countdown &amp; readiness.</p>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setFocusOpen(true)}
                className="flex flex-col justify-between gap-2.5 rounded-2xl bg-surface-low p-4 text-left transition-colors hover:bg-surface-container"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-mist-100 px-2.5 py-0.5 text-xs font-semibold text-mist-700">
                    Focus today
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-sage-600" aria-hidden="true">
                    timer
                  </span>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums">{focusMinsToday} min</p>
                  <p className="text-xs text-ink-soft">
                    {todaySessions.length} calm {todaySessions.length === 1 ? "session" : "sessions"} · Tap to start
                  </p>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* TOP-RIGHT ACCENT CARD: Exam Week Calendar */}
        <section className="flex flex-col justify-between gap-4 rounded-3xl bg-mist-100 p-5 text-mist-700 sm:p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Exam Week</h2>
            <Link href="/exams" className="text-xs font-semibold underline-offset-2 hover:underline">
              Timeline →
            </Link>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, idx) => (
              <span key={idx} className="text-xs font-semibold opacity-75">
                {d}
              </span>
            ))}
            {calendarDays.map((iso) => {
              const dayNum = Number(iso.slice(8, 10));
              const isToday = iso === today;
              const exam = examByDate.get(iso);
              return (
                <span
                  key={iso}
                  title={exam ? `${exam.subject} exam` : isToday ? "Today" : iso}
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                    isToday
                      ? "bg-sage-600 text-on-primary shadow-xs"
                      : exam
                        ? `${EXAM_COLOR_META[exam.color].chip} ring-1 ring-ink/15`
                        : "bg-surface/45"
                  }`}
                >
                  {dayNum}
                </span>
              );
            })}
          </div>

          <p className="text-xs font-semibold opacity-90">
            You showed up {weekly.consistencyDays} of the last 14 days.
          </p>
        </section>

        {/* BOTTOM-LEFT STACKED CARDS: Wellbeing anchors + Carry forward */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <section className="flex flex-col gap-3 rounded-3xl border border-outline-variant/50 bg-surface p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Wellbeing anchors</h2>
              <Link href="/routine" className="text-xs font-semibold text-sage-600 hover:underline">
                Routine
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => updateRoutineDay(today, { waterGlasses: glasses + 1, water: glasses + 1 >= waterGoal })}
                className={`flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs font-semibold transition-opacity hover:opacity-90 ${
                  routine.water ? "bg-mist-100 text-mist-700 ring-1 ring-sage-400" : "bg-surface-low text-ink"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    water_drop
                  </span>
                  Water
                </span>
                <span className="font-mono tabular-nums">
                  {glasses}/{waterGoal}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleRoutine(today, "meals")}
                className={`flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs font-semibold transition-opacity hover:opacity-90 ${
                  routine.meals ? "bg-sage-100 text-sage-700 ring-1 ring-sage-400" : "bg-surface-low text-ink"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    restaurant
                  </span>
                  Meals
                </span>
                <span className="font-mono tabular-nums">{mealsDoneCount}/3</span>
              </button>

              <button
                type="button"
                onClick={() => toggleRoutine(today, "breaks")}
                className={`flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs font-semibold transition-opacity hover:opacity-90 ${
                  routine.breaks ? "bg-sage-100 text-sage-700 ring-1 ring-sage-400" : "bg-surface-low text-ink"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    coffee
                  </span>
                  Breaks
                </span>
                <span>{routine.breaks ? "✓" : "Tap"}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleRoutine(today, "sleep")}
                className={`flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 py-2 text-left text-xs font-semibold transition-opacity hover:opacity-90 ${
                  routine.sleep ? "bg-lilac-100 text-lilac-700 ring-1 ring-sage-400" : "bg-surface-low text-ink"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    bedtime
                  </span>
                  Sleep
                </span>
                <span className="font-mono tabular-nums">{routine.sleepHours ? `${routine.sleepHours}h` : routine.sleep ? "✓" : "Tap"}</span>
              </button>
            </div>
          </section>

          <section className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border border-outline-variant/60 bg-surface-low p-5 sm:p-6">
            <div>
              <h2 className="font-display text-lg font-bold">Carry forward</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {behind > 0
                  ? `${behind} ${behind === 1 ? "task" : "tasks"} from earlier ${behind === 1 ? "is" : "are"} ready to move forward. No rush—pick a day that fits.`
                  : "You're all caught up. Nothing is waiting from earlier days."}
              </p>
            </div>
            <div>
              <Link
                href="/catch-up"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-sage-600 px-5 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90"
              >
                {behind > 0 ? "Take a look" : "Open catch-up"}
              </Link>
            </div>
          </section>
        </div>

        {/* BOTTOM-RIGHT WIDE CARD: Today's priorities */}
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-outline-variant/50 bg-surface p-5 shadow-xs sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Today&apos;s priorities</h2>
              <p className="text-sm text-ink-soft">
                {tasks.length} of {dailyLimit} priorities planned · Pick only what feels right
              </p>
            </div>
            <Link
              href="/tasks"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-sage-100 px-4 text-sm font-semibold text-sage-700 hover:bg-sage-200"
            >
              Manage all
            </Link>
          </div>

          {todaySubjects.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {["All", ...todaySubjects].map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    subjectFilter === subj ? "bg-sage-600 text-on-primary" : "bg-surface-container text-ink-soft"
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-3">
            {filteredTasks.map((t) => {
              const linkedExam = t.examId ? data.exams.find((e) => e.id === t.examId) : undefined;
              const chipCls = linkedExam ? EXAM_COLOR_META[linkedExam.color].chip : "bg-butter-100 text-butter-700";
              return (
                <article
                  key={t.id}
                  className={`flex h-full flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors ${
                    t.completed
                      ? "border-sage-200 bg-sage-100/50 opacity-85"
                      : "border-outline-variant/60 bg-surface-low"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${chipCls}`}>
                      {t.subject || "Priority"} · {t.priority}
                    </span>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={t.completed}
                      aria-label={`Mark "${t.title}" as ${t.completed ? "not done" : "done"}`}
                      onClick={() => toggleTask(t.id)}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-sage-600 transition-colors ${
                        t.completed ? "bg-sage-600 text-on-primary" : "bg-surface"
                      }`}
                    >
                      {t.completed && (
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          check
                        </span>
                      )}
                    </button>
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${t.completed ? "line-through" : ""}`}>{t.title}</p>
                    <p className="mt-1 text-xs text-ink-soft">{t.completed ? "Done" : "Tap circle when finished"}</p>
                  </div>
                </article>
              );
            })}

            {openSlots > 0 && !addingTask && (
              <button
                type="button"
                onClick={() => setAddingTask(true)}
                className="flex min-h-[132px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-outline-variant bg-surface-low/60 p-4 text-center transition-colors hover:border-sage-600"
              >
                <span className="material-symbols-outlined text-[24px] text-sage-600" aria-hidden="true">
                  add
                </span>
                <span className="text-sm font-semibold">+ Add a priority</span>
                <span className="text-xs text-ink-soft">
                  {openSlots} {openSlots === 1 ? "slot" : "slots"} open today
                </span>
              </button>
            )}
          </div>

          {addingTask && <TaskForm date={today} onDone={() => setAddingTask(false)} />}
          <SuggestionsPanel />
        </section>
      </div>

      {/* Mobile Floating Focus Timer Button */}
      <button
        type="button"
        onClick={() => setFocusOpen(true)}
        className="fixed bottom-[76px] right-4 z-30 inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-sage-600 px-5 text-sm font-semibold text-on-primary shadow-md md:hidden"
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          timer
        </span>
        Focus
      </button>

      {/* Focus Timer Modal */}
      {focusOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="focus-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-cream p-6 shadow-xl ring-1 ring-outline-variant">
            <div className="flex items-center justify-between">
              <h2 id="focus-modal-title" className="font-display text-lg font-bold">
                Calm Focus Timer
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setFocusOpen(false)}>
                Close
              </Button>
            </div>
            <FocusTimer />
          </div>
        </div>
      )}

      {/* 10s Check-in Modal */}
      {checkInOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl bg-cream p-6 shadow-xl ring-1 ring-outline-variant">
            <div className="flex items-center justify-between">
              <h2 id="checkin-modal-title" className="font-display text-lg font-bold">
                10-second gentle check-in
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setCheckInOpen(false)}>
                Close
              </Button>
            </div>
            <CheckInCard />
          </div>
        </div>
      )}

      <OverwhelmedModal open={overwhelmedOpen} onClose={() => setOverwhelmedOpen(false)} />
    </div>
  );
}
