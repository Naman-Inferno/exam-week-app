"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";

const inputCls =
  "w-full min-h-[44px] rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const configured = isSupabaseConfigured();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Cloud accounts are not configured on this server yet.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (err) {
        setError(friendlyAuthError(err.message));
      } else {
        setStatus("If an account exists for that email, we sent a password reset link.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <PageHeader
        eyebrow="Account recovery"
        title="Reset your password"
        subtitle="We'll send a quiet reset link to your email."
      />
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1 block text-sm font-medium">
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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

          <Button type="submit" variant="primary" disabled={busy || !configured} className="w-full">
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </form>

        <div className="mt-5 flex justify-between text-sm text-ink-soft">
          <Link href="/login" className="font-medium text-sage-600 hover:underline">
            Back to sign in
          </Link>
          <Link href="/" className="hover:underline">
            Continue as guest
          </Link>
        </div>
      </Card>
    </div>
  );
}
