"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isGoogleAuthEnabled, isSupabaseConfigured } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";

const inputCls =
  "w-full min-h-[44px] rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400";

export default function SignupPage() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const configured = isSupabaseConfigured();
  const googleEnabled = isGoogleAuthEnabled();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");

    if (password.length < 8) {
      setError("Please choose a password with at least 8 characters.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Cloud accounts are not configured on this server yet. You can continue using Guest mode.");
      return;
    }

    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { display_name: displayName.trim().slice(0, 60) },
        },
      });
      if (err) {
        setError(friendlyAuthError(err.message));
      } else {
        setStatus("Check your inbox for a confirmation link. You can keep planning as a guest in the meantime.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function signUpWithGoogle() {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setError("");
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <PageHeader
        eyebrow="Optional backup"
        title="Create an account"
        subtitle="Keep your exam week plan backed up across your phone and laptop."
      />
      <Card>
        {!configured && (
          <p className="mb-4 rounded-2xl bg-butter-100 px-4 py-3 text-sm text-butter-700">
            Cloud sync isn&apos;t configured yet. Your planner works fully in Guest mode on this device.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="mb-1 block text-sm font-medium">
              First name or nickname <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <input
              id="signup-name"
              type="text"
              maxLength={60}
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Aarav"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="mb-1 block text-sm font-medium">
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="mb-1 block text-sm font-medium">
              Password <span className="font-normal text-ink-soft">(8+ characters)</span>
            </label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            {busy ? "Creating…" : "Create account"}
          </Button>
        </form>

        {googleEnabled && configured && (
          <div className="mt-4 border-t border-outline-variant/50 pt-4">
            <Button variant="soft" onClick={signUpWithGoogle} className="w-full">
              Continue with Google
            </Button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
          <Link href="/login" className="font-medium text-sage-600 hover:underline">
            Already have an account? Sign in
          </Link>
          <Link href="/" className="hover:underline">
            Continue as guest
          </Link>
        </div>
      </Card>
    </div>
  );
}
