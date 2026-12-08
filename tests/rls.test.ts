import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";

const SQL_PATH = path.resolve(process.cwd(), "supabase/migrations/0001_init.sql");

test("migration enables RLS and defines policies + required indexes for every table", () => {
  const sql = fs.readFileSync(SQL_PATH, "utf8");
  const tables = [
    "profiles",
    "exams",
    "topics",
    "tasks",
    "task_moves",
    "routine_days",
    "focus_sessions",
    "daily_check_ins",
  ];
  for (const tbl of tables) {
    assert.match(sql, new RegExp(`alter table public\\.${tbl} enable row level security;`), `Missing RLS on ${tbl}`);
  }
  assert.match(sql, /idx_tasks_user_planned_date on public\.tasks \(user_id, planned_date\)/);
  assert.match(sql, /idx_tasks_user_updated on public\.tasks \(user_id, updated_at\)/);
  assert.match(sql, /create policy "profiles_select_own"/);
  assert.match(sql, /auth\.uid\(\) = user_id/);
});

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasLiveSupabase =
  Boolean(url && anonKey && serviceKey) &&
  !url!.includes("your-project-ref") &&
  !anonKey!.includes("your-supabase-anon-key");

test(
  "RLS isolates user A and user B rows on live Supabase instance",
  { skip: hasLiveSupabase ? false : "Live Supabase env vars not configured" },
  async () => {
    const admin = createClient(url!, serviceKey!, { auth: { autoRefreshToken: false, persistSession: false } });
    const emailA = `rls-a-${Date.now()}@example.com`;
    const emailB = `rls-b-${Date.now()}@example.com`;
    const password = "TestPassword123!";

    const { data: userAData, error: errA } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
    });
    assert.ifError(errA);
    const { data: userBData, error: errB } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
    });
    assert.ifError(errB);

    const userAId = userAData.user.id;
    const userBId = userBData.user.id;

    try {
      const clientA = createClient(url!, anonKey!);
      const clientB = createClient(url!, anonKey!);

      await clientA.auth.signInWithPassword({ email: emailA, password });
      await clientB.auth.signInWithPassword({ email: emailB, password });

      const taskId = crypto.randomUUID();
      const { error: insertErr } = await clientA.from("tasks").insert({
        id: taskId,
        user_id: userAId,
        title: "User A private task",
        subject: "Maths",
        priority: "high",
        planned_date: "2026-12-08",
        original_date: "2026-12-08",
        completed: false,
      });
      assert.ifError(insertErr);

      // User B cannot read User A's task
      const { data: bRead } = await clientB.from("tasks").select("*").eq("id", taskId);
      assert.equal(bRead?.length ?? 0, 0);

      // User B cannot update User A's task
      const { data: bUpdate } = await clientB.from("tasks").update({ title: "Hacked" }).eq("id", taskId).select();
      assert.equal(bUpdate?.length ?? 0, 0);

      // User B cannot insert a task pretending to be User A
      const { error: bInsertSpoof } = await clientB.from("tasks").insert({
        id: crypto.randomUUID(),
        user_id: userAId,
        title: "Spoofed task",
        subject: "Maths",
        priority: "low",
        planned_date: "2026-12-08",
        original_date: "2026-12-08",
        completed: false,
      });
      assert.ok(bInsertSpoof, "User B should not be able to insert with User A's user_id");

      // User A can still read their own task
      const { data: aRead } = await clientA.from("tasks").select("*").eq("id", taskId);
      assert.equal(aRead?.length, 1);
      assert.equal(aRead?.[0]?.title, "User A private task");
    } finally {
      await admin.auth.admin.deleteUser(userAId);
      await admin.auth.admin.deleteUser(userBId);
    }
  },
);
