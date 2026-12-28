import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
};

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Reset link expired
          </h1>
          <p className="text-sm leading-6 text-foreground-muted">
            For your security, password reset sessions expire quickly. Request a
            fresh link to choose a new password.
          </p>
        </div>
        <div className="space-y-2.5">
          <Link
            href="/forgot-password"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            Request a new link
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 w-full items-center justify-center rounded-xl text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-muted hover:text-foreground"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return <ResetPasswordForm />;
}