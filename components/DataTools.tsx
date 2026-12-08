"use client";
import { ChangeEvent, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { sanitize } from "@/lib/storage";
import { useStore } from "./StoreProvider";
import { SyncStatusBadge } from "./SyncStatusBadge";
import { Button } from "./ui";

export function DataTools() {
  const { data, syncState, authUser, loadDemo, clearAll, commitData } = useStore();
  const [ask, setAsk] = useState<"demo" | "clear" | null>(null);
  const [importMsg, setImportMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const hasData = data.tasks.length > 0 || Object.keys(data.routines).length > 0 || data.exams.length > 0;
  const strings = t(data.settings.locale);

  const confirm = (kind: "demo" | "clear") => {
    if (!hasData && kind === "demo") return loadDemo();
    setAsk(kind);
  };

  function exportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `examweek-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importJson(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = sanitize(JSON.parse(text));
      commitData(parsed);
      setImportMsg(`Imported ${parsed.tasks.length} tasks and ${parsed.exams.length} exams safely.`);
    } catch {
      setImportMsg("That file could not be read as valid Exam Week JSON.");
    } finally {
      e.target.value = "";
    }
  }

  return (
    <footer className="mx-auto max-w-5xl px-4 pb-28 pt-4 text-center text-xs text-ink-soft md:pb-10">
      <div className="mb-2 flex justify-center">
        <SyncStatusBadge state={syncState} signedIn={Boolean(authUser)} />
      </div>
      <p>
        {strings.privacyNote} {strings.shortPrivacy} Press <kbd className="rounded bg-sage-100 px-1.5 py-0.5 font-mono">?</kbd> for shortcuts.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {ask ? (
          <>
            <span>
              {ask === "demo" ? "Replace your current data with sample data?" : "Delete all tasks, exams, and routine progress?"}
            </span>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                ask === "demo" ? loadDemo() : clearAll();
                setAsk(null);
              }}
            >
              Yes
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setAsk(null)}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={() => confirm("demo")}>
              Load sample data
            </Button>
            <Button size="sm" variant="ghost" onClick={exportJson}>
              Export JSON
            </Button>
            <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>
              Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              aria-label="Import JSON backup"
              onChange={importJson}
            />
            <Button size="sm" variant="ghost" onClick={() => confirm("clear")} disabled={!hasData}>
              Clear all data
            </Button>
          </>
        )}
      </div>
      {importMsg && (
        <p role="status" className="mt-2 text-xs font-medium text-sage-700">
          {importMsg}
        </p>
      )}
    </footer>
  );
}
