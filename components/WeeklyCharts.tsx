"use client";
import { WeeklySummary } from "@/lib/insights";

export function WeeklyCharts({ summary }: { summary: WeeklySummary }) {
  const data = summary.minutesBySubject;
  const maxMins = Math.max(30, ...data.map((d) => d.minutes));

  if (data.length === 0) {
    return (
      <p className="rounded-2xl bg-sage-50 p-5 text-center text-sm text-ink-soft">
        Log a focus session on the Dashboard to see your study minutes by subject here.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="img"
        aria-label={`Study minutes by subject: ${data.map((d) => `${d.subject} ${d.minutes} minutes`).join(", ")}`}
      >
        <svg viewBox={`0 0 420 ${data.length * 42 + 12}`} className="w-full" aria-hidden="true">
          {data.map((d, i) => {
            const y = i * 42 + 8;
            const barW = Math.max(8, Math.round((d.minutes / maxMins) * 240));
            return (
              <g key={d.subject} transform={`translate(0, ${y})`}>
                <text x="0" y="18" className="fill-current text-xs font-medium">
                  {d.subject}
                </text>
                <rect x="110" y="4" width="240" height="20" rx="10" className="fill-sage-100" />
                <rect x="110" y="4" width={barW} height="20" rx="10" className="fill-sage-600" />
                <text x="360" y="18" className="fill-current text-xs font-semibold">
                  {d.minutes}m
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Screen-reader and print-friendly text table */}
      <ul className="sr-only">
        {data.map((d) => (
          <li key={d.subject}>
            {d.subject}: {d.minutes} minutes
          </li>
        ))}
      </ul>
    </div>
  );
}
