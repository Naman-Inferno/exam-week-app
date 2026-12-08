"use client";
import { routineCount, routineOn } from "@/lib/data";
import { addDays, weekdayLetter } from "@/lib/date";
import { useStore } from "./StoreProvider";

export function WeekStrip() {
  const { data, today } = useStore();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <ul className="grid grid-cols-7 gap-2">
      {days.map((d) => {
        const n = routineCount(routineOn(data, d));
        const isToday = d === today;
        return (
          <li key={d} className={`rounded-2xl p-2 text-center ${isToday ? "bg-sage-100 ring-2 ring-sage-400" : "bg-sage-50"}`}>
            <p className="text-xs text-ink-soft">{isToday ? "Today" : weekdayLetter(d)}</p>
            <p className="mt-1 text-lg font-bold">{n}<span className="text-xs font-normal text-ink-soft">/4</span></p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-sage-400" style={{ width: `${(n / 4) * 100}%` }} /></div>
          </li>
        );
      })}
    </ul>
  );
}
