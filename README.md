# Exam Week, Without the Crash

INT335 Design Thinking · Project P13 — a calm, realistic, guilt-free exam-week companion for hostel students.

## Key Features
- **Theme System (No-Flash & AA Contrast):** System (default, respects `prefers-color-scheme`), Warm Light, Night Study (deep green-charcoal `#121A16` / `#1B2620`), and High Contrast, plus optional **Auto night** after a chosen hour and `prefers-reduced-motion` support.
- **Guest Mode by Default + Optional Cloud Backup:** Works 100% offline in `localStorage` (`examweek.v3`) with no account required. Students can optionally sign in (Email/Password, Magic Link, or Google) to back up and sync across devices.
- **Exam-Aware Planning:** Add exams (date, time, color, weight 1–3), break syllabi into topics (`not_started` → `learning` → `revised` → `confident`), and view the Exam Week Timeline & readiness rings.
- **Calm Daily Limits:** Configurable 2–5 priority tasks per day (default 3) with full-day protection, reschedule history (`originalDate` preserved), and server-side re-validation using the same pure rules in `lib/data.ts`.
- **Focus & Wellbeing:** Timestamp-based Pomodoro timer, 10-second daily check-in, **"I'm overwhelmed"** reset mode, water/meals/sleep anchors, and hostel-aware nudges.
- **Insights & Reflection:** Weekly review (`/review`) with accessible SVG charts, consistency tracker, and print-to-PDF summary.

## Privacy Note
- **Guest:** Your data stays on this device (`localStorage`).
- **Signed in:** Your data is backed up to your private Supabase account, protected by Row Level Security (`user_id = auth.uid()`).
- No ads, no tracking, and no third-party analytics.

## Supabase Setup Steps (Manual)
1. **Create a free Supabase project** at [supabase.com](https://supabase.com).
2. **Copy API credentials** from **Project Settings → API** into `.env.local` (copy `.env.example` first):
   - `NEXT_PUBLIC_SUPABASE_URL` ← Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` ← `anon` public key
   - `SUPABASE_SERVICE_ROLE_KEY` ← `service_role` secret key (server-only, used strictly by `/api/account/delete`)
3. **Run the SQL migration**: Open **SQL Editor** in Supabase and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). This creates all tables, indexes, triggers, and Row Level Security policies.
4. **Configure Authentication**:
   - In **Authentication → Providers → Email**, ensure Email provider is enabled (and email confirmation is enabled as desired).
   - *(Optional)* In **Authentication → Providers → Google**, configure your Google OAuth Client ID/Secret and set `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true` in `.env.local`.
   - In **Authentication → URL Configuration**:
     - Set **Site URL** to `http://localhost:3000` (or your deployed URL).
     - Add **Redirect URLs**: `http://localhost:3000/auth/callback` and `https://<your-deployed-domain>/auth/callback`.

## Data Model (v3)
- Local persistence uses `examweek.v3` (with automatic lossless migration from `examweek.v1` and `examweek.v2`).
- Cloud tables (`supabase/migrations/0001_init.sql`): `profiles`, `exams`, `topics`, `tasks`, `task_moves`, `routine_days`, `focus_sessions`, `daily_check_ins`.
- Conflict resolution: local-first offline queue with per-record last-write-wins (`updated_at`) and soft-delete tombstones (`deleted_at`).

## Run, Test & Build
```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # TypeScript strict check
npm test           # Node test runner + tsx (tests/*.test.ts)
npm run test:e2e   # Playwright E2E + axe WCAG 2.2 AA checks
npm run build      # Production build
npm start          # Serve production build
```
