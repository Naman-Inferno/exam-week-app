-- Exam Week, Without the Crash — Supabase PostgreSQL Schema & Row Level Security
-- Schema version: 3

create extension if not exists "pgcrypto";

-- Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  theme text not null default 'system' check (theme in ('system', 'light', 'night', 'high-contrast')),
  settings jsonb not null default '{}'::jsonb,
  dismissed_suggestions text[] not null default '{}'::text[],
  schema_version int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Exams
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(trim(subject)) between 1 and 30),
  exam_date date not null,
  exam_time text check (exam_time is null or exam_time ~ '^\d{2}:\d{2}$'),
  color text not null default 'sage' check (color in ('sage', 'peach', 'mist', 'butter', 'lilac')),
  weight smallint not null default 2 check (weight between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_exams_user_updated on public.exams (user_id, updated_at);
create trigger exams_set_updated_at
  before update on public.exams
  for each row execute function public.set_updated_at();

-- 3. Topics
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  status text not null default 'not_started' check (status in ('not_started', 'learning', 'revised', 'confident')),
  confidence smallint check (confidence is null or confidence between 1 and 5),
  last_studied_at timestamptz,
  next_review_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_topics_user_updated on public.topics (user_id, updated_at);
create trigger topics_set_updated_at
  before update on public.topics
  for each row execute function public.set_updated_at();

-- 4. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  subject text not null default '' check (char_length(subject) <= 30),
  exam_id uuid references public.exams(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  planned_date date not null,
  original_date date not null,
  completed boolean not null default false,
  source text check (source is null or source in ('manual', 'suggested', 'spaced_revision')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_tasks_user_planned_date on public.tasks (user_id, planned_date);
create index if not exists idx_tasks_user_updated on public.tasks (user_id, updated_at);
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 5. Task Moves (reschedule history)
create table if not exists public.task_moves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  from_date date not null,
  to_date date not null,
  moved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_task_moves_user_updated on public.task_moves (user_id, updated_at);
create trigger task_moves_set_updated_at
  before update on public.task_moves
  for each row execute function public.set_updated_at();

-- 6. Routine Days
create table if not exists public.routine_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  water boolean not null default false,
  meals boolean not null default false,
  breaks boolean not null default false,
  sleep boolean not null default false,
  water_glasses int check (water_glasses is null or water_glasses >= 0),
  meals_detail jsonb,
  sleep_hours numeric(4,2) check (sleep_hours is null or (sleep_hours >= 0 and sleep_hours <= 24)),
  bedtime text check (bedtime is null or bedtime ~ '^\d{2}:\d{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, date)
);

create index if not exists idx_routine_days_user_updated on public.routine_days (user_id, updated_at);
create trigger routine_days_set_updated_at
  before update on public.routine_days
  for each row execute function public.set_updated_at();

-- 7. Focus Sessions
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  exam_id uuid references public.exams(id) on delete set null,
  subject text not null default 'General' check (char_length(subject) <= 30),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_minutes int not null check (duration_minutes between 1 and 480),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_focus_sessions_user_updated on public.focus_sessions (user_id, updated_at);
create trigger focus_sessions_set_updated_at
  before update on public.focus_sessions
  for each row execute function public.set_updated_at();

-- 8. Daily Check-Ins
create table if not exists public.daily_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  energy smallint not null check (energy between 1 and 5),
  mood smallint not null check (mood between 1 and 5),
  stress smallint not null check (stress between 1 and 5),
  note text check (note is null or char_length(note) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, date)
);

create index if not exists idx_daily_check_ins_user_updated on public.daily_check_ins (user_id, updated_at);
create trigger daily_check_ins_set_updated_at
  before update on public.daily_check_ins
  for each row execute function public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.exams enable row level security;
alter table public.topics enable row level security;
alter table public.tasks enable row level security;
alter table public.task_moves enable row level security;
alter table public.routine_days enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.daily_check_ins enable row level security;

-- Profiles policies (id = auth.uid())
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

-- User-owned tables policies (user_id = auth.uid())
do $$
declare
  tbl text;
begin
  foreach tbl in array array['exams', 'topics', 'tasks', 'task_moves', 'routine_days', 'focus_sessions', 'daily_check_ins']
  loop
    execute format('create policy "%1$s_select_own" on public.%1$s for select using (auth.uid() = user_id);', tbl);
    execute format('create policy "%1$s_insert_own" on public.%1$s for insert with check (auth.uid() = user_id);', tbl);
    execute format('create policy "%1$s_update_own" on public.%1$s for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl);
    execute format('create policy "%1$s_delete_own" on public.%1$s for delete using (auth.uid() = user_id);', tbl);
  end loop;
end;
$$;
