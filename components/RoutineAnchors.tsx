"use client";
import { routineOn } from "@/lib/data";
import { RoutineKey } from "@/lib/types";
import { useStore } from "./StoreProvider";

export const ANCHORS: { key: RoutineKey; label: string; emoji: string; tip: string; tone: string }[] = [
  { key: "water", label: "Water", emoji: "💧", tip: "Keep a bottle on your desk and sip between topics.", tone: "bg-mist-100 text-mist-700" },
  { key: "meals", label: "Meals", emoji: "🍽️", tip: "A proper meal helps you focus better than skipping it.", tone: "bg-peach-100 text-peach-700" },
  { key: "breaks", label: "Breaks", emoji: "☕", tip: "Stand up and stretch for five minutes after each session.", tone: "bg-butter-100 text-butter-700" },
  { key: "sleep", label: "Sleep", emoji: "🌙", tip: "Aim for a steady bedtime, since rest helps memory.", tone: "bg-lilac-100 text-lilac-700" },
];

export function RoutineAnchors({ showTips = false }: { showTips?: boolean }) {
  const { data, today, toggleRoutine, updateRoutineDay } = useStore();
  const day = routineOn(data, today);
  const waterGoal = data.settings.waterGoal;
  const glasses = day.waterGlasses ?? (day.water ? waterGoal : 0);
  const mealsDetail = day.mealsDetail ?? { breakfast: day.meals, lunch: day.meals, dinner: false };

  function setGlasses(next: number) {
    const clamped = Math.max(0, Math.min(20, next));
    updateRoutineDay(today, {
      waterGlasses: clamped,
      water: clamped >= waterGoal,
    });
  }

  function toggleMeal(part: "breakfast" | "lunch" | "dinner") {
    const next = { ...mealsDetail, [part]: !mealsDetail[part] };
    const count = [next.breakfast, next.lunch, next.dinner].filter(Boolean).length;
    updateRoutineDay(today, {
      mealsDetail: next,
      meals: count >= 2,
    });
  }

  return (
    <div className="space-y-4">
      <ul className={`grid gap-3 ${showTips ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {ANCHORS.map((a) => {
          const done = day[a.key];
          return (
            <li key={a.key}>
              <button
                type="button"
                aria-pressed={done}
                onClick={() => toggleRoutine(today, a.key)}
                className={`flex min-h-[44px] w-full gap-3 rounded-2xl p-4 transition-all ${
                  showTips ? "items-center text-left" : "flex-col items-center py-5 text-center"
                } ${done ? `${a.tone} ring-2 ring-sage-400` : "bg-sage-50 hover:bg-sage-100"}`}
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl ${a.tone}`} aria-hidden>
                  {a.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{a.label}</span>
                  <span className="block text-xs text-ink-soft">
                    {showTips ? a.tip : done ? "✓ Done" : "Tap when done"}
                  </span>
                </span>
                <span
                  className={`${showTips ? "flex" : "hidden"} h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-sm ${
                    done ? "border-sage-600 bg-sage-600 text-on-primary" : "border-sage-400 bg-surface"
                  }`}
                  aria-hidden
                >
                  {done && "✓"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {showTips && (
        <div className="grid gap-3 sm:grid-cols-3">
          {/* Water glass counter */}
          <div className="rounded-2xl bg-sage-50 p-3.5">
            <p className="text-xs font-semibold text-mist-700">💧 Water glasses</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Decrease water glasses"
                onClick={() => setGlasses(glasses - 1)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-lg font-bold ring-1 ring-sage-200"
              >
                −
              </button>
              <span className="text-sm font-semibold">
                {glasses} / {waterGoal}
              </span>
              <button
                type="button"
                aria-label="Increase water glasses"
                onClick={() => setGlasses(glasses + 1)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-lg font-bold ring-1 ring-sage-200"
              >
                +
              </button>
            </div>
          </div>

          {/* Meals detail */}
          <div className="rounded-2xl bg-sage-50 p-3.5">
            <p className="text-xs font-semibold text-peach-700">🍽️ Meals today</p>
            <div className="mt-2 flex gap-1.5">
              {(["breakfast", "lunch", "dinner"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mealsDetail[m]}
                  onClick={() => toggleMeal(m)}
                  className={`min-h-[38px] flex-1 rounded-xl px-2 text-xs font-medium capitalize ${
                    mealsDetail[m] ? "bg-peach-100 text-peach-700 ring-1 ring-peach-200" : "bg-surface text-ink-soft"
                  }`}
                >
                  {m.slice(0, 5)}
                </button>
              ))}
            </div>
          </div>

          {/* Sleep hours */}
          <div className="rounded-2xl bg-sage-50 p-3.5">
            <label htmlFor="sleep-hours" className="block text-xs font-semibold text-lilac-700">
              🌙 Sleep hours
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="sleep-hours"
                type="number"
                min={0}
                max={16}
                step={0.5}
                value={day.sleepHours ?? ""}
                placeholder="e.g. 7"
                onChange={(e) => {
                  const val = e.target.value === "" ? undefined : Number(e.target.value);
                  updateRoutineDay(today, {
                    sleepHours: val,
                    sleep: val !== undefined ? val >= 6 : day.sleep,
                  });
                }}
                className="w-full rounded-xl border border-sage-200 bg-surface px-3 py-1.5 text-sm"
              />
              <span className="text-xs text-ink-soft">hrs</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
