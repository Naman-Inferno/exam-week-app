# Exam Week, Without the Crash

INT335 Design Thinking · Project P13 — a calm, realistic, guilt-free exam-week companion for hostel students.

## Key Features
- **Exam-aware planning:** Add exams (date, time, color, weight 1–3), break syllabi into topics (`not_started` → `learning` → `revised` → `confident`), and view the Exam Week Timeline & readiness rings.
- **Smart, gentle suggestions:** Deterministic **Suggest my priorities** proposes today's tasks from exam proximity, weight, weak topics, and pending catch-up items—with human-readable reasons. Includes **spaced revision** (+1/+3/+7 days before exam) and **Rebalance my week** for catch-up.
- **Calm daily limits:** Configurable 2–5 priority tasks per day (default 3) with full-day protection. Completing a linked task bumps topic status with one-tap **Undo**.
- **Focus & wellbeing:** Timestamp-based Pomodoro timer (works when tab is backgrounded), 10-second daily check-in (energy/mood/stress), **"I'm overwhelmed"** mode (60s breathing + 1-task focus + move rest to tomorrow), water glass counter, meal breakdown, sleep hours, and hostel-aware quiet/mess nudges.
- **Insights & reflection:** Weekly review with accessible SVG charts, consistency tracker (missed days never reset progress), and print-to-PDF summary.
- **Offline-first & private:** PWA manifest + service worker, Warm Light / Night Study / High Contrast themes, low-power mode, JSON export/import, keyboard shortcuts (`?`).

## Architecture
```
app/ (Next.js App Router pages: Today, Tasks, Exams, Routine, Catch-up, Review, Settings)
  └── components/ (StoreProvider + UI components, lazy-loaded charts)
        └── lib/ (pure, unit-tested business logic — zero UI rules)
              ├── types.ts     (Schema v2 + v1 legacy types)
              ├── date.ts      (local-calendar, DST-safe date math)
              ├── data.ts      (tasks, routines, settings, demo data)
              ├── exams.ts     (exams, topics, readiness, topic bump)
              ├── planner.ts   (suggestions, spaced revision, rebalance)
              ├── focus.ts     (timer timestamp math, check-ins, overwhelmed move)
              ├── nudges.ts    (hostel quiet-hours, 90m break, meal nudges)
              ├── insights.ts  (weekly review, consistency, best time of day)
              ├── storage.ts   (StorageAdapter + v1 -> v2 migration + sanitizer)
              └── i18n.ts      (centralized strings)
```

## Data Model (v2) & Cloud Migration Path
Data is stored locally under `examweek.v2` (auto-migrated from `examweek.v1` with zero data loss). All persistence goes through `StorageAdapter` in `lib/storage.ts`.
To add opt-in cloud sync (Prisma + PostgreSQL or Supabase) without compromising privacy-first defaults:
1. Implement a `RemoteStorageAdapter` behind `StorageAdapter` gated by an opt-in setting.
2. Reuse the pure validation/mutation functions in `lib/data.ts`, `lib/exams.ts`, and `lib/planner.ts` inside API routes or Server Actions.

## Run, Test & Build
```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # TypeScript strict check
npm test           # Node test runner + tsx (tests/*.test.ts)
npm run build      # Production build
npm start          # Serve production build
```
