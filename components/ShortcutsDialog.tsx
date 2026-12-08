"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "./ui";

export function ShortcutsDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing) return;

      if (e.key === "?") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "n" && !e.metaKey && !e.ctrlKey) {
        router.push("/tasks");
      } else if (e.key === "e" && !e.metaKey && !e.ctrlKey) {
        router.push("/exams");
      } else if (e.key === "r" && !e.metaKey && !e.ctrlKey) {
        router.push("/review");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  if (!open) return null;

  const rows = [
    ["?", "Open / close keyboard shortcuts"],
    ["n", "Go to Tasks (quick-add)"],
    ["e", "Go to Exams & syllabus"],
    ["r", "Go to Weekly Review"],
    ["Esc", "Close dialog"],
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
    >
      <div className="w-full max-w-sm space-y-4 rounded-3xl bg-cream p-6 shadow-xl ring-1 ring-sage-200">
        <div className="flex items-center justify-between">
          <h2 id="shortcuts-title" className="text-lg font-bold">
            Keyboard shortcuts
          </h2>
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
        <ul className="space-y-2 text-sm">
          {rows.map(([k, desc]) => (
            <li key={k} className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2">
              <span className="text-ink-soft">{desc}</span>
              <kbd className="rounded-lg bg-sage-100 px-2 py-0.5 font-mono text-xs font-semibold text-sage-700">{k}</kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
