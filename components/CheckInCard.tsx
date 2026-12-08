"use client";
import { useState } from "react";
import { useStore } from "./StoreProvider";
import { Button } from "./ui";

const SCALES = [1, 2, 3, 4, 5] as const;

export function CheckInCard() {
  const { data, today, saveCheckIn } = useStore();
  const existing = data.checkIns[today];
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(existing?.energy ?? 3);
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(existing?.mood ?? 3);
  const [stress, setStress] = useState<1 | 2 | 3 | 4 | 5>(existing?.stress ?? 3);
  const [note, setNote] = useState(existing?.note ?? "");
  const [saved, setSaved] = useState(false);

  function save() {
    saveCheckIn({ date: today, energy, mood, stress, note });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  const row = (label: string, value: 1 | 2 | 3 | 4 | 5, onChange: (v: 1 | 2 | 3 | 4 | 5) => void, low: string, high: string) => (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-ink-soft">
          {low} → {high}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label}>
        {SCALES.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={`min-h-[40px] rounded-xl border text-sm font-semibold transition-colors ${
              value === n
                ? "border-transparent bg-sage-600 text-on-primary"
                : "border-sage-200 bg-surface text-ink-soft hover:bg-sage-50"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {row("Energy", energy, setEnergy, "Drained", "Rested")}
      {row("Mood", mood, setMood, "Heavy", "Steady")}
      {row("Stress", stress, setStress, "Calm", "High")}
      <div>
        <label htmlFor="checkin-note" className="mb-1 block text-xs font-medium">
          Quick note <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id="checkin-note"
          value={note}
          maxLength={160}
          onChange={(e) => setNote(e.target.value)}
          placeholder="How's your head right now?"
          className="w-full rounded-2xl border border-sage-200 bg-surface px-3.5 py-2 text-sm"
        />
      </div>
      <div className="flex items-center gap-3">
        <Button size="sm" variant="primary" onClick={save}>
          {existing ? "Update check-in" : "Save 10s check-in"}
        </Button>
        {saved && (
          <span role="status" className="text-xs font-medium text-sage-700">
            Saved. Be kind to yourself today.
          </span>
        )}
      </div>
    </div>
  );
}
