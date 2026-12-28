"use client";

import { useActionState } from "react";
import { updatePassword } from "@/lib/auth/actions";
import {
  AuthAlert,
  PasswordField,
  SubmitButton,
} from "@/components/auth/auth-ui";

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(updatePassword, null);

  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;
  const passwordError = fieldErrors?.password?.[0];
  const confirmPasswordError = fieldErrors?.confirmPassword?.[0];

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Set a new password
        </h1>
        <p className="text-sm text-foreground-muted">
          Choose a strong password for your TaskFlow account.
        </p>
      </div>

      {state && !state.ok ? (
        <AuthAlert tone="error" message={state.message} />
      ) : null}

      <form action={formAction} noValidate className="space-y-4">
        <PasswordField
          id="reset-password"
          name="password"
          label="New password"
          autoComplete="new-password"
          placeholder="Enter a new password"
          minLength={8}
          hint="Use at least 8 characters."
          error={passwordError}
        />

        <PasswordField
          id="reset-confirm-password"
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          minLength={8}
          error={confirmPasswordError}
        />

        <SubmitButton
          label="Update password"
          pendingLabel="Updating password..."
          isPending={isPending}
        />
      </form>
    </div>
  );
}