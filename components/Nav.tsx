"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { unfinishedBefore } from "@/lib/data";
import { OverwhelmedModal } from "./OverwhelmedModal";
import { useStore } from "./StoreProvider";

const RAIL_ITEMS = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/tasks", label: "Tasks", icon: "checklist" },
  { href: "/exams", label: "Exams", icon: "calendar_month" },
  { href: "/routine", label: "Routine", icon: "self_improvement" },
  { href: "/catch-up", label: "Catch-up", icon: "forward" },
];

export function Nav() {
  const path = usePathname();
  const { ready, data, today, resolvedTheme, updateSettings } = useStore();
  const [overwhelmedOpen, setOverwhelmedOpen] = useState(false);
  const badge = ready ? unfinishedBefore(data, today).length : 0;
  const isNight = resolvedTheme === "night";

  const toggleTheme = () => {
    if (isNight) {
      updateSettings({ theme: "light", autoNightEnabled: false });
    } else {
      updateSettings({ theme: "night" });
    }
  };

  return (
    <>
      {/* Desktop Left Vertical Icon Rail */}
      <aside
        aria-label="Primary navigation"
        className="sticky top-0 hidden h-screen w-[88px] shrink-0 flex-col items-center justify-between border-r border-outline-variant/50 bg-surface-low px-4 py-6 md:flex"
      >
        <div className="flex flex-col items-center gap-6">
          <Link
            href="/"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-600 text-on-primary shadow-xs"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>
              spa
            </span>
            <span className="sr-only">Exam Week Home</span>
          </Link>

          <nav aria-label="Main sections" className="flex flex-col items-center gap-2 rounded-full bg-surface-container p-1.5">
            {RAIL_ITEMS.map((it) => {
              const active = path === it.href;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  title={it.label}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-sage-600 text-on-primary" : "text-ink-soft hover:bg-surface-high"
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    aria-hidden="true"
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    {it.icon}
                  </span>
                  <span className="sr-only">
                    {it.href === "/catch-up" && badge > 0 ? `${it.label} (${badge})` : it.label}
                  </span>
                  {it.href === "/catch-up" && badge > 0 && (
                    <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-peach-100 px-1 font-mono text-[11px] font-semibold text-peach-700">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            title={isNight ? "Switch to Warm Light" : "Switch to Night Study"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container text-ink hover:bg-surface-high"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{isNight ? "light_mode" : "dark_mode"}</span>
            <span className="sr-only">{isNight ? "Switch to Warm Light" : "Switch to Night Study"}</span>
          </button>
          <Link
            href="/review"
            title="Weekly Review"
            aria-current={path === "/review" ? "page" : undefined}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              path === "/review" ? "bg-sage-600 text-on-primary" : "bg-surface-container text-ink hover:bg-surface-high"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">bar_chart</span>
            <span className="sr-only">Weekly Review</span>
          </Link>
          <Link
            href="/settings"
            title="Settings"
            aria-current={path === "/settings" ? "page" : undefined}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              path === "/settings" ? "bg-sage-600 text-on-primary" : "bg-surface-container text-ink hover:bg-surface-high"
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">settings</span>
            <span className="sr-only">Settings</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-outline-variant/40 bg-cream/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-600 text-on-primary">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>
              spa
            </span>
          </span>
          <span className="font-display text-base font-bold">Exam Week</span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOverwhelmedOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-peach-100 px-3 text-xs font-semibold text-peach-700"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              favorite
            </span>
            Overwhelmed
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title={isNight ? "Switch to Warm Light" : "Switch to Night Study"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-ink"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{isNight ? "light_mode" : "dark_mode"}</span>
            <span className="sr-only">{isNight ? "Switch to Warm Light" : "Switch to Night Study"}</span>
          </button>
          <Link
            href="/review"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-ink"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">bar_chart</span>
            <span className="sr-only">Weekly Review</span>
          </Link>
          <Link
            href="/settings"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-low text-ink"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">settings</span>
            <span className="sr-only">Settings</span>
          </Link>
        </div>
      </header>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t border-outline-variant/60 bg-surface/95 px-2 py-1 backdrop-blur md:hidden"
      >
        {RAIL_ITEMS.map((it) => {
          const active = path === it.href;
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                active ? "text-sage-600" : "text-ink-soft"
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                aria-hidden="true"
                style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {it.icon}
              </span>
              <span>{it.label}</span>
              {it.href === "/catch-up" && badge > 0 && (
                <span className="absolute right-3 top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-peach-100 px-1 font-mono text-[11px] font-semibold text-peach-700">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <OverwhelmedModal open={overwhelmedOpen} onClose={() => setOverwhelmedOpen(false)} />
    </>
  );
}
