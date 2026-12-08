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
  const { data, today, toggleRoutine } = useStore();
  const day = routineOn(data, today);
  return (
    <ul className={`grid gap-3 ${showTips ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
      {ANCHORS.map((a) => {
        const done = day[a.key];
        return (
          <li key={a.key}>
            <button type="button" aria-pressed={done} onClick={() => toggleRoutine(today, a.key)}
              className={`flex w-full gap-3 rounded-2xl p-4 transition-all ${showTips ? "items-center text-left" : "flex-col items-center py-5 text-center"} ${done ? `${a.tone} ring-2 ring-sage-400` : "bg-sage-50 hover:bg-sage-100"}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl ${a.tone}`} aria-hidden>{a.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{a.label}</span>
                <span className="block text-xs text-ink-soft">{showTips ? a.tip : done ? "✓ Done" : "Tap when done"}</span>
              </span>
              <span className={`${showTips ? "flex" : "hidden"} h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-sm ${done ? "border-sage-600 bg-sage-600 text-white" : "border-sage-400 bg-white"}`} aria-hidden>{done && "✓"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
