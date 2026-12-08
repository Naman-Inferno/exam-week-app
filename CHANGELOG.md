# Changelog

## v2.0.0
- **Schema v2 & Migration:** Added `examweek.v2` schema behind `StorageAdapter` with automatic, lossless migration from `examweek.v1`.
- **Exam-Aware Core:** Added Exams & Syllabus tracking (`/exams`), Exam Week Timeline, readiness rings, task-to-topic linking with status bump + undo, and configurable daily priority limits (2–5) in `/settings`.
- **Smart, Gentle Planning:** Added deterministic `suggestPriorities`, spaced revision reminders (+1/+3/+7 days before exam), and `Rebalance my week` in Catch-up.
- **Focus & Wellbeing:** Added timestamp-based Pomodoro timer, 10-second daily check-in, **"I'm overwhelmed"** reset mode (60s breathing + 1 task + move rest to tomorrow), upgraded routine anchors (water counter, meal breakdown, sleep hours), and hostel-aware nudges & settings.
- **Insights & Reflection:** Added Weekly Review (`/review`) with accessible SVG charts, 14-day consistency tracker, soft insight, and print-to-PDF export.
- **Platform & Polish:** Added PWA manifest & service worker, Warm Light / Night Study / High Contrast themes, low-power mode, 3-step onboarding, keyboard shortcuts (`?`), JSON export/import, and i18n scaffolding.

## v1.0.0
- Initial prototype: 3-priority daily checklist, routine anchors, catch-up rescheduling, and `localStorage` persistence (`examweek.v1`).
