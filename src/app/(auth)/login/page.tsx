import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/auth/redirects";
import { getCurrentUser } from "@/lib/auth/session";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_start_failed:
    "Could not start Google sign-in right now. Please try again.",
  auth_callback_failed:
    "Sign-in verification failed or expired. Please try again.",
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : "";
  const nextPath = getSafeNextPath(rawNext);

  const user = await getCurrentUser();
  if (user) {
    redirect(nextPath);
  }

  const rawError = typeof params.error === "string" ? params.error : "";
  const urlErrorMessage = Object.hasOwn(AUTH_ERROR_MESSAGES, rawError)
    ? AUTH_ERROR_MESSAGES[rawError]
    : null;

  return <LoginForm nextPath={nextPath} urlErrorMessage={urlErrorMessage} />;
}