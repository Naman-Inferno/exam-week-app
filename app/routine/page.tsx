"use client";
import { CheckInCard } from "@/components/CheckInCard";
import { RoutineAnchors } from "@/components/RoutineAnchors";
import { useStore } from "@/components/StoreProvider";
import { WeekStrip } from "@/components/WeekStrip";
import { Card, PageHeader } from "@/components/ui";
import { routineCount, routineOn } from "@/lib/data";
import { formatLong } from "@/lib/date";

export default function RoutinePage() {
  const { data, today } = useStore();
  const n = routineCount(routineOn(data, today));
  return (
    <>
      <PageHeader
        eyebrow="Routine tracker"
        title="Look after yourself"
        subtitle={`${formatLong(today)} · ${n} of 4 anchors done`}
      />
      <div className="space-y-5">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Today&apos;s anchors</h2>
          <RoutineAnchors showTips />
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-semibold">10-second check-in</h2>
          <CheckInCard />
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-semibold">Last 7 days</h2>
          <p className="mb-4 text-sm text-ink-soft">Anchors completed each day. Progress, not perfection.</p>
          <WeekStrip />
        </Card>
      </div>
    </>
  );
}
