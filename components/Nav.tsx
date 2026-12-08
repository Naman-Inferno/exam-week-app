"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { unfinishedBefore } from "@/lib/data";
import { useStore } from "./StoreProvider";

const ITEMS = [
  { href: "/", label: "Dashboard", icon: "🏠" },
  { href: "/tasks", label: "Tasks", icon: "✅" },
  { href: "/routine", label: "Routine", icon: "💧" },
  { href: "/catch-up", label: "Catch-up", icon: "🔄" },
];

export function Nav() {
  const path = usePathname();
  const { ready, data, today } = useStore();
  const badge = ready ? unfinishedBefore(data, today).length : 0;

  const link = (it: (typeof ITEMS)[number], mobile: boolean) => {
    const active = path === it.href;
    return (
      <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
        className={`relative flex items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors ${
          mobile ? "flex-1 flex-col gap-0.5 py-1.5 text-xs" : "px-4 py-2"
        } ${active ? "bg-sage-100 text-sage-700" : "text-ink-soft hover:bg-sage-50"}`}>
        <span aria-hidden>{it.icon}</span>{it.label}
        {it.href === "/catch-up" && badge > 0 && (
          <span className="rounded-full bg-peach-200 px-1.5 text-xs font-semibold text-peach-700" aria-label={`${badge} unfinished`}>{badge}</span>
        )}
      </Link>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-sage-100 bg-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-200 text-lg" aria-hidden>🌿</span>
            <span className="leading-tight">
              <span className="block text-sm font-bold">Exam Week, Without the Crash</span>
              <span className="hidden text-xs text-ink-soft sm:block">A simple routine checklist for hostel students</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden gap-1 md:flex">{ITEMS.map((i) => link(i, false))}</nav>
        </div>
      </header>
      <nav aria-label="Main mobile" className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t border-sage-100 bg-white/95 px-2 py-1.5 backdrop-blur md:hidden">
        {ITEMS.map((i) => link(i, true))}
      </nav>
    </>
  );
}
