"use client";
import { CatchUpItem } from "@/components/CatchUpItem";
import { RebalanceBanner } from "@/components/RebalanceBanner";
import { useStore } from "@/components/StoreProvider";
import { Card, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { tasksOn, unfinishedBefore } from "@/lib/data";

export default function CatchUpPage() {
  const { data, today } = useStore();
  const earlier = unfinishedBefore(data, today);
  const laterToday = tasksOn(data, today).filter((t) => !t.completed);

  return (
    <>
      <PageHeader eyebrow="Catch-up" title="Unfinished, not failed" subtitle="Carry tasks forward or give them a new day. The original details are always kept." />
      <div className="space-y-5">
        <RebalanceBanner />
        <Card>
          <h2 className="mb-4 text-lg font-semibold">From earlier days {earlier.length > 0 && <span className="text-ink-soft">({earlier.length})</span>}</h2>
          {earlier.length === 0 ? (
            <EmptyState emoji="🌤️" title="You're all caught up" text="Nothing is waiting from earlier days. Unfinished tasks will show up here." />
          ) : (
            <ul className="space-y-3">{earlier.map((t) => <CatchUpItem key={t.id} task={t} overdue />)}</ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-semibold">Still open today</h2>
          <p className="mb-4 text-sm text-ink-soft">Running out of energy? Move something to another day.</p>
          {laterToday.length === 0 ? (
            <EmptyState emoji="🎉" title="Nothing open for today" text="Add a priority to plan your day."
              action={<LinkButton href="/tasks" variant="primary">Go to tasks</LinkButton>} />
          ) : (
            <ul className="space-y-3">{laterToday.map((t) => <CatchUpItem key={t.id} task={t} overdue={false} />)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}
