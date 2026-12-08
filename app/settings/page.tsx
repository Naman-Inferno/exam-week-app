"use client";
import { FormEvent, useEffect, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { Button, Card, LinkButton, PageHeader } from "@/components/ui";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { friendlyAuthError } from "@/lib/supabase/errors";
import { MAX_DAILY_LIMIT, MIN_DAILY_LIMIT, ThemeMode } from "@/lib/types";

const input = "w-full rounded-2xl border border-sage-200 bg-surface px-4 py-2.5 text-sm";

export default function SettingsPage() {
  const { data, updateSettings, authUser, authReady, signOut, refreshAuthUser, clearAll } = useStore();
  const s = data.settings;
  const configured = isSupabaseConfigured();

  const [displayName, setDisplayName] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [deleteText, setDeleteText] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteErr, setDeleteErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (authUser) setDisplayName(authUser.displayName);
  }, [authUser]);

  async function saveDisplayName(e: FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !authUser) return;
    setBusy(true);
    try {
      const clean = displayName.trim().slice(0, 60);
      const { error } = await supabase.auth.updateUser({ data: { display_name: clean } });
      if (error) {
        setProfileMsg(friendlyAuthError(error.message));
      } else {
        await supabase.from("profiles").update({ display_name: clean }).eq("id", authUser.id);
        await refreshAuthUser();
        setProfileMsg("Display name saved.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordMsg("");
    if (newPassword.length < 8) {
      setPasswordMsg("Please choose a password with at least 8 characters.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPasswordMsg(friendlyAuthError(error.message));
      } else {
        setNewPassword("");
        setPasswordMsg("Password updated.");
      }
    } finally {
      setBusy(false);
    }
  }

  function exportMyData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `examweek-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAccount() {
    setDeleteErr("");
    if (deleteText !== "DELETE") {
      setDeleteErr("Please type DELETE to confirm.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteText }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteErr(body.error ?? "Could not delete your account right now.");
        return;
      }
      clearAll();
      await signOut();
      setDeleteOpen(false);
      setDeleteText("");
    } catch {
      setDeleteErr("Network error while deleting your account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Preferences"
        title="Pace & hostel settings"
        subtitle="Adjust limits, focus blocks, mess timings, and gentle reminders to fit your hostel routine."
      />
      <div className="space-y-5">
        <Card>
          <h2 className="mb-2 text-lg font-semibold">Theme</h2>
          <p className="mb-4 text-sm text-ink-soft">
            Follow your device, or choose warm light, calm night-study, or high contrast.
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Theme">
            {(
              [
                ["system", "◐ System"],
                ["light", "☀️ Warm Light"],
                ["night", "🌙 Night Study"],
                ["high-contrast", "◑ High Contrast"],
              ] as [ThemeMode, string][]
            ).map(([mode, label]) => (
              <Button key={mode} variant={s.theme === mode ? "primary" : "soft"} onClick={() => updateSettings({ theme: mode })}>
                {label}
              </Button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-3 text-sm">
            <label htmlFor="auto-night-toggle" className="flex cursor-pointer items-center gap-3">
              <input
                id="auto-night-toggle"
                type="checkbox"
                checked={s.autoNightEnabled === true}
                onChange={(e) => updateSettings({ autoNightEnabled: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
              <span>Auto night: switch to Night Study automatically after</span>
            </label>
            <select
              aria-label="Auto night start hour"
              value={s.autoNightHour ?? 22}
              disabled={!s.autoNightEnabled}
              onChange={(e) => updateSettings({ autoNightHour: Number(e.target.value) })}
              className="rounded-xl border border-sage-200 bg-surface px-3 py-1.5 text-sm disabled:opacity-50"
            >
              {[18, 19, 20, 21, 22, 23, 0].map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, "0")}:00
                </option>
              ))}
            </select>
          </div>
        </Card>

        <Card>
          <h2 className="mb-2 text-lg font-semibold">Daily priority limit</h2>
          <p className="mb-4 text-sm text-ink-soft">
            Choose how many priorities fit a realistic day (2–5). Keeping this small prevents burnout.
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Daily priority limit">
            {[2, 3, 4, 5].map((n) => (
              <Button
                key={n}
                variant={s.dailyLimit === n ? "primary" : "soft"}
                onClick={() => updateSettings({ dailyLimit: Math.min(MAX_DAILY_LIMIT, Math.max(MIN_DAILY_LIMIT, n)) })}
              >
                {n} priorities {n === 3 ? "(Default)" : ""}
              </Button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Water &amp; focus defaults</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="water-goal" className="mb-1 block text-sm font-medium">
                Daily water goal (glasses)
              </label>
              <input
                id="water-goal"
                type="number"
                min={1}
                max={20}
                value={s.waterGoal}
                onChange={(e) => updateSettings({ waterGoal: Number(e.target.value) || 8 })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="focus-mins" className="mb-1 block text-sm font-medium">
                Focus block (minutes)
              </label>
              <input
                id="focus-mins"
                type="number"
                min={5}
                max={120}
                value={s.focusMinutes}
                onChange={(e) => updateSettings({ focusMinutes: Number(e.target.value) || 25 })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="break-mins" className="mb-1 block text-sm font-medium">
                Break length (minutes)
              </label>
              <input
                id="break-mins"
                type="number"
                min={1}
                max={30}
                value={s.breakMinutes}
                onChange={(e) => updateSettings({ breakMinutes: Number(e.target.value) || 5 })}
                className={input}
              />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Hostel routine &amp; gentle nudges</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="quiet-start" className="mb-1 block text-sm font-medium">
                Quiet hours start
              </label>
              <input
                id="quiet-start"
                type="time"
                value={s.quietHoursStart ?? "23:00"}
                onChange={(e) => updateSettings({ quietHoursStart: e.target.value })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="quiet-end" className="mb-1 block text-sm font-medium">
                Quiet hours end
              </label>
              <input
                id="quiet-end"
                type="time"
                value={s.quietHoursEnd ?? "07:00"}
                onChange={(e) => updateSettings({ quietHoursEnd: e.target.value })}
                className={input}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="meal-breakfast" className="mb-1 block text-sm font-medium">
                Breakfast / Mess time
              </label>
              <input
                id="meal-breakfast"
                type="time"
                value={s.mealTimes?.breakfast ?? "08:00"}
                onChange={(e) => updateSettings({ mealTimes: { ...s.mealTimes, breakfast: e.target.value } })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="meal-lunch" className="mb-1 block text-sm font-medium">
                Lunch time
              </label>
              <input
                id="meal-lunch"
                type="time"
                value={s.mealTimes?.lunch ?? "13:00"}
                onChange={(e) => updateSettings({ mealTimes: { ...s.mealTimes, lunch: e.target.value } })}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="meal-dinner" className="mb-1 block text-sm font-medium">
                Dinner time
              </label>
              <input
                id="meal-dinner"
                type="time"
                value={s.mealTimes?.dinner ?? "20:00"}
                onChange={(e) => updateSettings({ mealTimes: { ...s.mealTimes, dinner: e.target.value } })}
                className={input}
              />
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-2.5 text-sm">
              <span>Gentle in-app nudges (late-night, 90m break, missed meals)</span>
              <input
                type="checkbox"
                checked={s.nudgesEnabled}
                onChange={(e) => updateSettings({ nudgesEnabled: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-2.5 text-sm">
              <span>Soft chime when focus timer ends</span>
              <input
                type="checkbox"
                checked={s.soundEnabled}
                onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl bg-sage-50 px-4 py-2.5 text-sm">
              <span>Low battery / power-cut mode (reduces animations &amp; blur)</span>
              <input
                type="checkbox"
                checked={s.lowPowerMode}
                onChange={(e) => updateSettings({ lowPowerMode: e.target.checked })}
                className="h-5 w-5 accent-sage-600"
              />
            </label>
          </div>
        </Card>

        <Card>
          <h2 className="mb-2 text-lg font-semibold">Account &amp; cloud backup</h2>
          {!authReady ? (
            <p className="text-sm text-ink-soft">Checking account status…</p>
          ) : authUser ? (
            <div className="space-y-5">
              <p className="text-sm text-ink-soft">
                Signed in as <strong className="text-ink">{authUser.email}</strong>. Your plan is backed up to your private account.
              </p>

              <form onSubmit={saveDisplayName} className="flex flex-wrap items-end gap-3">
                <div className="min-w-[220px] flex-1">
                  <label htmlFor="account-display-name" className="mb-1 block text-sm font-medium">
                    Display name
                  </label>
                  <input
                    id="account-display-name"
                    type="text"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name or nickname"
                    className={input}
                  />
                </div>
                <Button type="submit" variant="soft" disabled={busy}>
                  Save name
                </Button>
              </form>
              {profileMsg && (
                <p role="status" aria-live="polite" className="text-sm text-sage-700">
                  {profileMsg}
                </p>
              )}

              <form onSubmit={changePassword} className="flex flex-wrap items-end gap-3">
                <div className="min-w-[220px] flex-1">
                  <label htmlFor="account-new-password" className="mb-1 block text-sm font-medium">
                    Change password
                  </label>
                  <input
                    id="account-new-password"
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (8+ characters)"
                    className={input}
                  />
                </div>
                <Button type="submit" variant="soft" disabled={busy || !newPassword}>
                  Update password
                </Button>
              </form>
              {passwordMsg && (
                <p role="status" aria-live="polite" className="text-sm text-sage-700">
                  {passwordMsg}
                </p>
              )}

              <div className="flex flex-wrap gap-2 border-t border-outline-variant/50 pt-4">
                <Button variant="soft" onClick={exportMyData}>
                  Export my data
                </Button>
                <Button variant="ghost" onClick={() => void signOut()}>
                  Sign out
                </Button>
                <Button variant="danger" onClick={() => setDeleteOpen((v) => !v)}>
                  Delete my account
                </Button>
              </div>

              {deleteOpen && (
                <div className="rounded-2xl bg-peach-100 p-4 text-sm text-peach-700">
                  <p className="font-semibold">Permanently delete your account and all cloud data?</p>
                  <p className="mt-1">
                    Type <strong>DELETE</strong> below to confirm. This cannot be undone.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      aria-label="Type DELETE to confirm account deletion"
                      value={deleteText}
                      onChange={(e) => setDeleteText(e.target.value)}
                      placeholder="DELETE"
                      className="rounded-xl border border-peach-200 bg-surface px-3 py-2 text-sm text-ink"
                    />
                    <Button size="sm" variant="danger" disabled={busy || deleteText !== "DELETE"} onClick={deleteAccount}>
                      Confirm delete
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                  {deleteErr && (
                    <p role="alert" aria-live="polite" className="mt-2 font-medium">
                      {deleteErr}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-ink-soft">
                Guest mode is active — your data stays on this device. Sign in to back up and use your plan on any device.
              </p>
              {!configured && (
                <p className="rounded-2xl bg-sage-50 px-3.5 py-2.5 text-xs text-ink-soft">
                  Cloud sync is not configured in this environment yet, so guest mode is used automatically.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <LinkButton href="/login" variant="primary">
                  Sign in
                </LinkButton>
                <LinkButton href="/signup" variant="soft">
                  Create account
                </LinkButton>
                <Button variant="ghost" onClick={exportMyData}>
                  Export my data
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
