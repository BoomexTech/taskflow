"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Shield,
  Sun,
  User,
} from "lucide-react";
import { signOut, updatePassword, updateProfile } from "@/lib/auth/actions";
import type { ProfileRecord, ThemePreference } from "@/lib/auth/types";
import { useTheme } from "@/components/theme/theme-provider";
import { PasswordField } from "@/components/auth/auth-ui";
import { AvatarUploader } from "@/components/settings/avatar-uploader";
import { ReminderToggle } from "@/components/pwa/reminder-toggle";

interface SettingsViewProps {
  userEmail: string;
  profile: ProfileRecord | null;
}

const THEME_OPTIONS: readonly {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function SettingsView({ userEmail, profile }: SettingsViewProps) {
  const { setTheme } = useTheme();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [themePref, setThemePref] = useState<ThemePreference>(
    profile?.theme_preference ?? "system"
  );

  const [profileState, profileAction, isSavingProfile] = useActionState(
    updateProfile,
    null
  );
  const [passwordState, passwordAction, isSavingPassword] = useActionState(
    updatePassword,
    null
  );

  const profileErrors =
    profileState && !profileState.ok ? profileState.fieldErrors : undefined;
  const passwordErrors =
    passwordState && !passwordState.ok ? passwordState.fieldErrors : undefined;

  const handleThemeSelect = (next: ThemePreference) => {
    setThemePref(next);
    if (next === "light" || next === "dark") {
      setTheme(next);
    } else {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      setTheme(prefersDark ? "dark" : "light");
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Settings
        </h1>
        <p className="text-sm text-foreground-muted">
          Manage your profile, appearance, and account security.
        </p>
      </div>

      {/* Profile & Appearance */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <User className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Profile &amp; appearance
            </h2>
            <p className="text-xs text-foreground-muted">{userEmail}</p>
          </div>
        </div>

        <form action={profileAction} noValidate className="space-y-5">
          {profileState ? (
            <div
              role={profileState.ok ? "status" : "alert"}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                profileState.ok
                  ? "border-success/25 bg-success-soft text-success"
                  : "border-danger/25 bg-danger-soft text-danger"
              }`}
            >
              {profileState.ok ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{profileState.message}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-foreground">
              Profile photo
            </span>
            <AvatarUploader
              currentUrl={profile?.avatar_url ?? null}
              displayName={fullName || userEmail}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="settings-name"
                className="block text-sm font-medium text-foreground"
              >
                Full name
              </label>
              <input
                id="settings-name"
                name="fullName"
                type="text"
                maxLength={120}
                placeholder="Your name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                aria-invalid={Boolean(profileErrors?.fullName?.[0])}
                className="w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
              {profileErrors?.fullName?.[0] ? (
                <p className="text-xs text-danger">
                  {profileErrors.fullName[0]}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-foreground">
              Theme preference
            </span>
            <input type="hidden" name="themePreference" value={themePref} />
            <div className="grid grid-cols-3 gap-2.5 sm:max-w-sm">
              {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
                const selected = themePref === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleThemeSelect(value)}
                    aria-pressed={selected}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors sm:text-sm ${
                      selected
                        ? "border-primary bg-primary-soft text-primary-soft-foreground"
                        : "border-border bg-surface text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-65"
            >
              {isSavingProfile ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save profile</span>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Notifications */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-foreground-secondary">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Notifications
            </h2>
            <p className="text-xs text-foreground-muted">
              Manage browser alerts for due and overdue tasks.
            </p>
          </div>
        </div>

        <ReminderToggle />
      </section>

      {/* Password */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-foreground-secondary">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Security
            </h2>
            <p className="text-xs text-foreground-muted">
              Update your account password or sign out of this device.
            </p>
          </div>
        </div>

        <form action={passwordAction} noValidate className="space-y-4">
          {passwordState && !passwordState.ok ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{passwordState.message}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PasswordField
              id="settings-new-password"
              name="password"
              label="New password"
              autoComplete="new-password"
              placeholder="Enter new password"
              minLength={8}
              hint="Use at least 8 characters."
              error={passwordErrors?.password?.[0]}
            />
            <PasswordField
              id="settings-confirm-password"
              name="confirmPassword"
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Re-enter new password"
              minLength={8}
              error={passwordErrors?.confirmPassword?.[0]}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-danger/25 bg-danger-soft px-4 text-sm font-medium text-danger transition-opacity hover:opacity-90"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <button
              type="submit"
              disabled={isSavingPassword}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-65"
            >
              {isSavingPassword ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update password</span>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}