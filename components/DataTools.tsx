"use client";
import { useState } from "react";
import { useStore } from "./StoreProvider";
import { Button } from "./ui";

export function DataTools() {
  const { data, loadDemo, clearAll } = useStore();
  const [ask, setAsk] = useState<"demo" | "clear" | null>(null);
  const hasData = data.tasks.length > 0 || Object.keys(data.routines).length > 0;

  const confirm = (kind: "demo" | "clear") => {
    if (!hasData && kind === "demo") return loadDemo();
    setAsk(kind);
  };

  return (
    <footer className="mx-auto max-w-5xl px-4 pb-28 pt-4 text-center text-xs text-ink-soft md:pb-10">
      <p>INT335 Design Thinking · Project P13 · Your data stays in this browser.</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {ask ? (
          <>
            <span>{ask === "demo" ? "Replace your current data with sample data?" : "Delete all tasks and routine progress?"}</span>
            <Button size="sm" variant="danger" onClick={() => { ask === "demo" ? loadDemo() : clearAll(); setAsk(null); }}>Yes</Button>
            <Button size="sm" variant="ghost" onClick={() => setAsk(null)}>Cancel</Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={() => confirm("demo")}>Load sample data</Button>
            <Button size="sm" variant="ghost" onClick={() => confirm("clear")} disabled={!hasData}>Clear all data</Button>
          </>
        )}
      </div>
    </footer>
  );
}
