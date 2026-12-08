"use client";
import { useState } from "react";
import { ExamColor, ThemeMode } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { Button } from "./ui";

export function OnboardingModal() {
  const { ready, data, today, addExam, updateSettings, loadDemo } = useStore();
  const [step, setStep] = useState(1);
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState(today);
  const [color, setColor] = useState<ExamColor>("peach");
  const [error, setError] = useState("");

  if (!ready || data.settings.onboardingCompleted) return null;
  if (data.tasks.length > 0 || data.exams.length > 0) return null;

  function finish() {
    updateSettings({ onboardingCompleted: true });
  }

  function saveFirstExam() {
    if (!subject.trim()) {
      setStep(2);
      return;
    }
    const err = addExam({ subject, date: date || today, color, weight: 2 });
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep(2);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <div className="w-full max-w-md space-y-5 rounded-3xl bg-cream p-6 shadow-xl ring-1 ring-sage-200">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-peach-700">Step {step} of 3</span>
          <button type="button" onClick={finish} className="text-xs font-medium text-ink-soft underline">
            Skip setup
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <h2 id="onboarding-title" className="text-xl font-bold">
              Welcome! What&apos;s your next exam?
            </h2>
            <p className="text-sm text-ink-soft">
              Add one exam to get started, or load sample data to explore right away.
            </p>
            <input
              value={subject}
              maxLength={30}
              onChange={(e) => {
                setSubject(e.target.value);
                setError("");
              }}
              placeholder="e.g. Maths"
              aria-label="Exam subject"
              className="w-full rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm"
            />
            <input
              type="date"
              value={date || today}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Exam date"
              className="w-full rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm"
            />
            <div className="flex gap-2">
              {(["peach", "mist", "sage", "lilac"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`flex-1 rounded-full py-1.5 text-xs font-medium capitalize ${
                    color === c ? "bg-sage-600 text-on-primary" : "bg-sage-100 text-sage-700"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            {error && <p className="text-xs text-peach-700">{error}</p>}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="primary" onClick={saveFirstExam}>
                {subject.trim() ? "Save & continue" : "Continue"}
              </Button>
              <Button
                variant="soft"
                onClick={() => {
                  loadDemo();
                  finish();
                }}
              >
                Load sample data
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h2 id="onboarding-title" className="text-xl font-bold">
              Pick a calm daily limit
            </h2>
            <p className="text-sm text-ink-soft">
              How many priorities feel realistic on an exam day? (We recommend 3.)
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[2, 3, 4, 5].map((n) => (
                <Button
                  key={n}
                  variant={data.settings.dailyLimit === n ? "primary" : "soft"}
                  onClick={() => updateSettings({ dailyLimit: n })}
                >
                  {n}
                </Button>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button variant="primary" onClick={() => setStep(3)}>
                Next
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <h2 id="onboarding-title" className="text-xl font-bold">
              Choose your study theme
            </h2>
            <p className="text-sm text-ink-soft">
              Switch anytime in Settings — including a dark &ldquo;night study&rdquo; theme for 1 a.m. hostel sessions.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["light", "☀️ Warm Light"],
                  ["night", "🌙 Night Study"],
                  ["high-contrast", "◐ High Contrast"],
                ] as [ThemeMode, string][]
              ).map(([mode, label]) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={data.settings.theme === mode ? "primary" : "soft"}
                  onClick={() => updateSettings({ theme: mode })}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button variant="primary" onClick={finish}>
                Start planning
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
