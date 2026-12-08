"use client";
import { useStore } from "@/components/StoreProvider";
import { Button, Card, PageHeader } from "@/components/ui";
import { MAX_DAILY_LIMIT, MIN_DAILY_LIMIT, ThemeMode } from "@/lib/types";

const input = "w-full rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm";

export default function SettingsPage() {
  const { data, updateSettings } = useStore();
  const s = data.settings;

  return (
    <>
      <PageHeader
        eyebrow="Preferences"
        title="Pace & hostel settings"
        subtitle="Adjust limits, focus blocks, mess timings, and gentle reminders to fit your hostel routine."
      />
      <div className="space-y-5">
        <Card>
          <h2 className="mb-2 text-lg font-semibold">Theme</h2>
          <p className="mb-4 text-sm text-ink-soft">
            Choose warm light, dark night-study for late hostel hours, or high contrast.
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Theme">
            {(
              [
                ["light", "☀️ Warm Light"],
                ["night", "🌙 Night Study"],
                ["high-contrast", "◐ High Contrast"],
              ] as [ThemeMode, string][]
            ).map(([mode, label]) => (
              <Button key={mode} variant={s.theme === mode ? "primary" : "soft"} onClick={() => updateSettings({ theme: mode })}>
                {label}
              </Button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-2 text-lg font-semibold">Daily priority limit</h2>
          <p className="mb-4 text-sm text-ink-soft">
            Choose how many priorities fit a realistic day (2–5). Keeping this small prevents burnout.
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Daily priority limit">
            {[2, 3, 4, 5].map((n) => (
              <Button
                key={n}
                variant={s.dailyLimit === n ? "primary" : "soft"}
                onClick={() => updateSettings({ dailyLimit: Math.min(MAX_DAILY_LIMIT, Math.max(MIN_DAILY_LIMIT, n)) })}
              >
                {n} priorities {n === 3 ? "(Default)" : ""}
              </Button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Water &amp; focus defaults</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="water-goal" className="mb-1 block text-sm font-medium">
                Daily water goal (glasses)
              </label>
              <input
                id="water-goal"
                type="number"
                min={1}
                max={20}
                value={s.waterGoal}
                onChange={(e) => updateSettings({ waterGoal: Number(e.target.value) || 8 })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="focus-mins" className="mb-1 block text-sm font-medium">
                Focus block (minutes)
              </label>
              <input
                id="focus-mins"
                type="number"
                min={5}
                max={120}
                value={s.focusMinutes}
                onChange={(e) => updateSettings({ focusMinutes: Number(e.target.value) || 25 })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="break-mins" className="mb-1 block text-sm font-medium">
                Break length (minutes)
              </label>
              <input
                id="break-mins"
                type="number"
                min={1}
                max={30}
                value={s.breakMinutes}
                onChange={(e) => updateSettings({ breakMinutes: Number(e.target.value) || 5 })}
                className={input}
              />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Hostel routine &amp; gentle nudges</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quiet-start" className="mb-1 block text-sm font-medium">
                Quiet hours start
              </label>
              <input
                id="quiet-start"
                type="time"
                value={s.quietHoursStart ?? "23:00"}
                onChange={(e) => updateSettings({ quietHoursStart: e.target.value })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="quiet-end" className="mb-1 block text-sm font-medium">
                Quiet hours end
              </label>
              <input
                id="quiet-end"
                type="time"
                value={s.quietHoursEnd ?? "07:00"}
                onChange={(e) => updateSettings({ quietHoursEnd: e.target.value })}
                className={input}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="meal-breakfast" className="mb-1 block text-sm font-medium">
                Breakfast / Mess time
              </label>
              <input
                id="meal-breakfast"
                type="time"
                value={s.mealTimes?.breakfast ?? "08:00"}
                onChange={(e) => updateSettings({ mealTimes: { ...s.mealTimes, breakfast: e.target.value } })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="meal-lunch" className="mb-1 block text-sm font-medium">
                Lunch time
              </label>
              <input
                id="meal-lunch"
                type="time"
                value={s.mealTimes?.lunch ?? "13:00"}
                onChange={(e) => updateSettings({ mealTimes: { ...s.mealTimes, lunch: e.target.value } })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="meal-dinner" className="mb-1 block text-sm font-medium">
                Dinner time
              </label>
              <input
                id="meal-dinner"
                type="time"
                value={s.mealTimes?.dinner ?? "20:00"}
                onChange={(e) => updateSettings({ mealTimes: { ...s.mealTimes, dinner: e.target.value } })}
                className={input}
              />
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-2.5 text-sm">
              <span>Gentle in-app nudges (late-night, 90m break, missed meals)</span>
              <input
                type="checkbox"
                checked={s.nudgesEnabled}
                onChange={(e) => updateSettings({ nudgesEnabled: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-2.5 text-sm">
              <span>Soft chime when focus timer ends</span>
              <input
                type="checkbox"
                checked={s.soundEnabled}
                onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-2.5 text-sm">
              <span>Low battery / power-cut mode (reduces animations &amp; blur)</span>
              <input
                type="checkbox"
                checked={s.lowPowerMode}
                onChange={(e) => updateSettings({ lowPowerMode: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
            </label>
          </div>
        </Card>
      </div>
    </>
  );
}
