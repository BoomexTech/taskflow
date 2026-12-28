"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { signUpWithEmail } from "@/lib/auth/actions";
import {
  AuthAlert,
  AuthDivider,
  GoogleAuthButton,
  PasswordField,
  SubmitButton,
} from "@/components/auth/auth-ui";

export function SignupForm() {
  const [state, formAction, isPending] = useActionState(signUpWithEmail, null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  if (state?.ok) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Check your email
          </h1>
          <p className="text-sm leading-6 text-foreground-muted">
            {state.message}
          </p>
        </div>
        {email ? (
          <p className="rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-sm font-medium text-foreground">
            {email}
          </p>
        ) : null}
        <p className="text-xs text-foreground-muted">
          Didn&apos;t see it? Check your spam or promotions folder.
        </p>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  const fullNameError = fieldErrors?.fullName?.[0];
  const emailError = fieldErrors?.email?.[0];
  const passwordError = fieldErrors?.password?.[0];

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="text-sm text-foreground-muted">
          Start organizing lists, tasks, and streaks in minutes.
        </p>
      </div>

      {state && !state.ok ? (
        <AuthAlert tone="error" message={state.message} />
      ) : null}

      <GoogleAuthButton label="Sign up with Google" />

      <AuthDivider label="or sign up with email" />

      <form action={formAction} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="signup-name"
            className="block text-sm font-medium text-foreground"
          >
            Full name
          </label>
          <input
            id="signup-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            maxLength={120}
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            aria-invalid={Boolean(fullNameError)}
            aria-describedby={fullNameError ? "signup-name-error" : undefined}
            className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
              fullNameError
                ? "border-danger focus:border-danger focus:ring-danger/25"
                : "border-border-strong focus:border-primary focus:ring-primary/25"
            }`}
          />
          {fullNameError ? (
            <p id="signup-name-error" className="text-xs text-danger">
              {fullNameError}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signup-email"
            className="block text-sm font-medium text-foreground"
          >
            Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "signup-email-error" : undefined}
            className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
              emailError
                ? "border-danger focus:border-danger focus:ring-danger/25"
                : "border-border-strong focus:border-primary focus:ring-primary/25"
            }`}
          />
          {emailError ? (
            <p id="signup-email-error" className="text-xs text-danger">
              {emailError}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="signup-password"
          name="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          minLength={8}
          hint="Use at least 8 characters."
          error={passwordError}
        />

        <SubmitButton
          label="Create account"
          pendingLabel="Creating account..."
          isPending={isPending}
        />
      </form>

      <p className="text-center text-sm text-foreground-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary-soft-foreground hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}