# Exam Week, Without the Crash
INT335 Design Thinking · Project P13 — a simple daily routine checklist for hostel students.

## Run
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests for the checklist rules
npm run build && npm start   # production build
```
Requires Node 18.18+ (tested on Node 22).

## Demo tip
Click **Load sample data** in the footer to get unfinished tasks from earlier days, so the Catch-up flow can be shown straight away.

## Notes
- Data is saved in the browser (`localStorage`, key `examweek.v1`) and survives refresh.
- To move to PostgreSQL + Prisma later, replace `lib/storage.ts` and the actions in `components/StoreProvider.tsx`; the pure rules in `lib/data.ts` stay unchanged.
