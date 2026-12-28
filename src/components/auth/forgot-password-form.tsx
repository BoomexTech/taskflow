"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requestPasswordReset } from "@/lib/auth/actions";
import { AuthAlert, SubmitButton } from "@/components/auth/auth-ui";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordReset,
    null
  );
  const [email, setEmail] = useState("");

  const emailError =
    state && !state.ok ? state.fieldErrors?.email?.[0] : undefined;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Forgot password?
        </h1>
        <p className="text-sm text-foreground-muted">
          Enter your email and we&apos;ll send a link to reset your password.
        </p>
      </div>

      {state ? (
        <AuthAlert
          tone={state.ok ? "success" : "error"}
          message={state.message}
        />
      ) : null}

      <form action={formAction} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="forgot-email"
            className="block text-sm font-medium text-foreground"
          >
            Email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "forgot-email-error" : undefined}
            className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground-muted transition-colors focus:outline-none focus:ring-2 ${
              emailError
                ? "border-danger focus:border-danger focus:ring-danger/25"
                : "border-border-strong focus:border-primary focus:ring-primary/25"
            }`}
          />
          {emailError ? (
            <p id="forgot-email-error" className="text-xs text-danger">
              {emailError}
            </p>
          ) : null}
        </div>

        <SubmitButton
          label="Send reset link"
          pendingLabel="Sending link..."
          isPending={isPending}
        />
      </form>

      <div className="text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </div>
    </div>
  );
}