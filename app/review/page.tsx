"use client";
import dynamic from "next/dynamic";
import { useStore } from "@/components/StoreProvider";
import { Button, Card, PageHeader, ProgressBar } from "@/components/ui";
import { formatShort } from "@/lib/date";
import { weeklySummary } from "@/lib/insights";

const WeeklyCharts = dynamic(() => import("@/components/WeeklyCharts").then((m) => m.WeeklyCharts), {
  loading: () => <div className="h-28 animate-pulse rounded-2xl bg-sage-50" />,
});

export default function ReviewPage() {
  const { data, today } = useStore();
  const w = weeklySummary(data, today);

  return (
    <>
      <PageHeader
        eyebrow="Weekly review"
        title="Steady, not perfect"
        subtitle={`${formatShort(w.days[0])} – ${formatShort(w.days[6])}`}
        action={
          <Button size="sm" variant="soft" onClick={() => window.print()} className="print:hidden">
            🖨️ Save / Print PDF
          </Button>
        }
      />

      <div className="space-y-5">
        {/* Soft insight */}
        <Card className="bg-sage-50">
          <p className="text-xs font-semibold uppercase tracking-widest text-sage-700">Gentle reflection</p>
          <p className="mt-1 text-base font-medium">{w.softInsight}</p>
        </Card>

        {/* Key metrics */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Consistency (14d)</p>
            <p className="mt-1 text-3xl font-bold">{w.consistencyDays} days</p>
            <p className="mt-1 text-xs text-ink-soft">Missed days never reset your progress.</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Focus logged</p>
            <p className="mt-1 text-3xl font-bold">{w.totalStudyMinutes}m</p>
            <p className="mt-1 text-xs text-ink-soft">
              {w.bestTimeOfDay ? `Best time: ${w.bestTimeOfDay}` : "Across the last 7 days"}
            </p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Tasks finished</p>
            <p className="mt-1 text-3xl font-bold">{w.tasksCompleted}</p>
            <p className="mt-1 text-xs text-ink-soft">{w.tasksCarriedForward} carried forward gently</p>
          </Card>
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Routine anchors</p>
            <p className="mt-1 text-3xl font-bold">{w.routineConsistencyPercent}%</p>
            <div className="mt-2">
              <ProgressBar label="Weekly anchors" value={w.routineConsistencyPercent} max={100} />
            </div>
          </Card>
        </div>

        {/* Chart */}
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Study minutes by subject</h2>
          <WeeklyCharts summary={w} />
        </Card>
      </div>
    </>
  );
}
