"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isGoogleAuthEnabled, isSupabaseConfigured } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";

const inputCls =
  "w-full min-h-[44px] rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "magic">("password");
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

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Cloud accounts are not configured on this server yet. You can continue using Guest mode.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "magic") {
        const { error: err } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (err) {
          setError(friendlyAuthError(err.message));
        } else {
          setStatus("If an account exists for that email, we sent a sign-in link.");
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) {
          setError(friendlyAuthError(err.message));
        } else {
          router.push("/");
          router.refresh();
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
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
        title="Sign in"
        subtitle="Sign in to back up and use your plan on any device."
      />
      <Card>
        {!configured && (
          <p className="mb-4 rounded-2xl bg-butter-100 px-4 py-3 text-sm text-butter-700">
            Cloud sync isn&apos;t configured yet. Your planner works fully in Guest mode on this device.
          </p>
        )}

        <div className="mb-4 grid grid-cols-2 gap-2" role="tablist" aria-label="Sign-in method">
          <Button
            variant={mode === "password" ? "primary" : "soft"}
            role="tab"
            aria-selected={mode === "password"}
            onClick={() => {
              setMode("password");
              setError("");
              setStatus("");
            }}
          >
            Password
          </Button>
          <Button
            variant={mode === "magic" ? "primary" : "soft"}
            role="tab"
            aria-selected={mode === "magic"}
            onClick={() => {
              setMode("magic");
              setError("");
              setStatus("");
            }}
          >
            Magic link
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-sm font-medium">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputCls}
            />
          </div>

          {mode === "password" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-medium">
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs font-medium text-sage-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
              />
            </div>
          )}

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
            {busy ? "Working…" : mode === "magic" ? "Send sign-in link" : "Sign in"}
          </Button>
        </form>

        {googleEnabled && configured && (
          <div className="mt-4 border-t border-outline-variant/50 pt-4">
            <Button variant="soft" onClick={signInWithGoogle} className="w-full">
              Continue with Google
            </Button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
          <Link href="/signup" className="font-medium text-sage-600 hover:underline">
            Create an account
          </Link>
          <Link href="/" className="hover:underline">
            Continue as guest
          </Link>
        </div>
      </Card>
    </div>
  );
}
