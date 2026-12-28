"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { signInWithGoogle } from "@/lib/auth/actions";

export function AuthLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          inverted
            ? "bg-white/15 text-white ring-1 ring-white/25 dark:bg-primary-soft dark:text-primary-soft-foreground dark:ring-primary/25"
            : "bg-primary text-primary-foreground shadow-sm"
        }`}
      >
        <CheckSquare className="h-5 w-5" aria-hidden="true" />
      </span>
      <span
        className={`text-lg font-semibold tracking-tight ${
          inverted ? "text-white dark:text-foreground" : "text-foreground"
        }`}
      >
        TaskFlow
      </span>
    </div>
  );
}

interface AuthAlertProps {
  tone: "error" | "success";
  message: string;
}

export function AuthAlert({ tone, message }: AuthAlertProps) {
  const isError = tone === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-5 ${
        isError
          ? "border-danger/25 bg-danger-soft text-danger"
          : "border-success/25 bg-success-soft text-success"
      }`}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{message}</span>
    </div>
  );
}

export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="relative flex items-center py-1">
      <div className="grow border-t border-border" />
      <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wider text-foreground-muted">
        {label}
      </span>
      <div className="grow border-t border-border" />
    </div>
  );
}

interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  error?: string;
  hint?: string;
  minLength?: number;
  maxLength?: number;
  labelAction?: React.ReactNode;
}

export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  placeholder = "Enter your password",
  error,
  hint,
  minLength,
  maxLength = 128,
  labelAction,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-foreground"
        >
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 pr-11 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
            error
              ? "border-danger focus:border-danger focus:ring-danger/25"
              : "border-border-strong focus:border-primary focus:ring-primary/25"
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-foreground-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-foreground-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface SubmitButtonProps {
  label: string;
  pendingLabel: string;
  isPending: boolean;
}

export function SubmitButton({
  label,
  pendingLabel,
  isPending,
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={isPending}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-65"
    >
      {isPending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{pendingLabel}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </button>
  );
}

function GoogleSubmitInner({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 disabled:cursor-not-allowed disabled:opacity-65"
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Connecting to Google...</span>
        </>
      ) : (
        <>
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{label}</span>
        </>
      )}
    </button>
  );
}

interface GoogleAuthButtonProps {
  nextPath?: string;
  label?: string;
}

export function GoogleAuthButton({
  nextPath = "",
  label = "Continue with Google",
}: GoogleAuthButtonProps) {
  return (
    <form action={signInWithGoogle} className="w-full">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      <GoogleSubmitInner label={label} />
    </form>
  );
}