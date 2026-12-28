"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signInWithEmail } from "@/lib/auth/actions";
import {
  AuthAlert,
  AuthDivider,
  GoogleAuthButton,
  PasswordField,
  SubmitButton,
} from "@/components/auth/auth-ui";

interface LoginFormProps {
  nextPath: string;
  urlErrorMessage?: string | null;
}

export function LoginForm({ nextPath, urlErrorMessage }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(signInWithEmail, null);
  const [email, setEmail] = useState("");

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  const emailError = fieldErrors?.email?.[0];
  const passwordError = fieldErrors?.password?.[0];
  const bannerMessage = state ? state.message : urlErrorMessage;
  const bannerTone: "error" | "success" = state?.ok ? "success" : "error";

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Welcome back
        </h1>
        <p className="text-sm text-foreground-muted">
          Sign in to access your lists, tasks, and analytics.
        </p>
      </div>

      {bannerMessage ? (
        <AuthAlert tone={bannerTone} message={bannerMessage} />
      ) : null}

      <GoogleAuthButton nextPath={nextPath} />

      <AuthDivider label="or continue with email" />

      <form action={formAction} noValidate className="space-y-4">
        {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-foreground"
          >
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "login-email-error" : undefined}
            className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
              emailError
                ? "border-danger focus:border-danger focus:ring-danger/25"
                : "border-border-strong focus:border-primary focus:ring-primary/25"
            }`}
          />
          {emailError ? (
            <p id="login-email-error" className="text-xs text-danger">
              {emailError}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          error={passwordError}
          labelAction={
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-primary-soft-foreground transition-colors hover:underline"
            >
              Forgot password?
            </Link>
          }
        />

        <SubmitButton
          label="Sign in"
          pendingLabel="Signing in..."
          isPending={isPending}
        />
      </form>

      <p className="text-center text-sm text-foreground-muted">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-semibold text-primary-soft-foreground hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}