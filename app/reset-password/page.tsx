"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { friendlyAuthError } from "@/lib/supabase/errors";

const inputCls =
  "w-full min-h-[44px] rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");

    if (password.length < 8) {
      setError("Please choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Those passwords don't match yet.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Cloud accounts are not configured on this server yet.");
      return;
    }

    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(friendlyAuthError(err.message));
      } else {
        setStatus("Your password has been updated. You can return to your planner now.");
        setPassword("");
        setConfirm("");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <PageHeader
        eyebrow="Account recovery"
        title="Choose a new password"
        subtitle="Pick something memorable that's at least 8 characters."
      />
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-password" className="mb-1 block text-sm font-medium">
              New password
            </label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="reset-confirm" className="mb-1 block text-sm font-medium">
              Confirm new password
            </label>
            <input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputCls}
            />
          </div>

          <div aria-live="polite" className="min-h-[20px]">
            {error && (
              <p role="alert" className="rounded-2xl bg-peach-100 px-4 py-2.5 text-sm text-peach-700">
                {error}
              </p>
            )}
            {status && (
              <p role="status" className="rounded-2xl bg-sage-100 px-4 py-2.5 text-sm text-sage-700">
                {status}
              </p>
            )}
          </div>

          <Button type="submit" variant="primary" disabled={busy} className="w-full">
            {busy ? "Saving…" : "Update password"}
          </Button>
        </form>

        <div className="mt-5 text-center text-sm text-ink-soft">
          <Link href="/" className="font-medium text-sage-600 hover:underline">
            Return to planner
          </Link>
        </div>
      </Card>
    </div>
  );
}
