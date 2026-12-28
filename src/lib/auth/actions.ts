"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeNextPath } from "@/lib/auth/redirects";
import { getCurrentUser } from "@/lib/auth/session";
import type { ActionResult, ProfileRecord, ThemePreference } from "@/lib/auth/types";
import {
  forgotPasswordSchema,
  getFieldErrors,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from "@/lib/validation/auth";

const THEME_VALUES = new Set<string>(["system", "light", "dark"]);

function toThemePreference(value: string): ThemePreference {
  return THEME_VALUES.has(value) ? (value as ThemePreference) : "system";
}

function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getAppBaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (
        parsed.protocol === "https:" ||
        (process.env.NODE_ENV === "development" &&
          parsed.protocol === "http:" &&
          (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"))
      ) {
        return parsed.origin;
      }
    } catch {
      return null;
    }
  }

  if (process.env.NODE_ENV === "development") {
    return "http://localhost:3000";
  }

  return null;
}

export async function signUpWithEmail(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse({
    fullName: readFormString(formData, "fullName"),
    email: readFormString(formData, "email"),
    password: readFormString(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const baseUrl = getAppBaseUrl();
  if (!baseUrl) {
    return {
      ok: false,
      message: "Authentication is temporarily unavailable.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${baseUrl}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return {
      ok: false,
      message: "Could not create your account right now. Please try again.",
    };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    ok: true,
    message: "Check your email to confirm your account before signing in.",
  };
}

export async function signInWithEmail(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = signInSchema.safeParse({
    email: readFormString(formData, "email"),
    password: readFormString(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const nextPath = getSafeNextPath(readFormString(formData, "next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      message: "Invalid email or password, or your email has not been confirmed yet.",
    };
  }

  redirect(nextPath);
}

export async function signInWithGoogle(formData: FormData): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl || !supabaseUrl) {
    redirect("/login?error=oauth_start_failed");
  }

  const nextPath = getSafeNextPath(readFormString(formData, "next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${baseUrl}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    },
  });

  if (error || !data.url) {
    redirect("/login?error=oauth_start_failed");
  }

  let safeOAuthUrl: string | null = null;
  try {
    const targetUrl = new URL(data.url);
    const expectedOrigin = new URL(supabaseUrl).origin;
    if (targetUrl.protocol === "https:" && targetUrl.origin === expectedOrigin) {
      safeOAuthUrl = targetUrl.toString();
    }
  } catch {
    safeOAuthUrl = null;
  }

  if (!safeOAuthUrl) {
    redirect("/login?error=oauth_start_failed");
  }

  redirect(safeOAuthUrl);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function requestPasswordReset(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse({
    email: readFormString(formData, "email"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Enter a valid email address.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const baseUrl = getAppBaseUrl();
  if (!baseUrl) {
    return {
      ok: false,
      message: "Password reset is temporarily unavailable.",
    };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
  });

  return {
    ok: true,
    message: "If an account exists for that email, we sent a password reset link.",
  };
}

export async function updatePassword(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Your reset session expired. Please request a new reset link.",
    };
  }

  const parsed = updatePasswordSchema.safeParse({
    password: readFormString(formData, "password"),
    confirmPassword: readFormString(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      message: "Could not update your password. Please try again.",
    };
  }

  redirect("/dashboard");
}

export async function updateProfile(
  _prevState: ActionResult<ProfileRecord> | null,
  formData: FormData
): Promise<ActionResult<ProfileRecord>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Please sign in to update your profile.",
    };
  }

  const rawInput: {
    fullName?: string;
    avatarUrl?: string;
    themePreference?: string;
  } = {};

  if (formData.has("fullName")) {
    rawInput.fullName = readFormString(formData, "fullName");
  }
  if (formData.has("avatarUrl")) {
    rawInput.avatarUrl = readFormString(formData, "avatarUrl");
  }
  if (formData.has("themePreference")) {
    rawInput.themePreference = readFormString(formData, "themePreference");
  }

  const parsed = updateProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const updates: {
    full_name?: string | null;
    avatar_url?: string | null;
    theme_preference?: ThemePreference;
  } = {};

  if (parsed.data.fullName !== undefined) {
    updates.full_name = parsed.data.fullName;
  }
  if (parsed.data.avatarUrl !== undefined) {
    updates.avatar_url = parsed.data.avatarUrl;
  }
  if (parsed.data.themePreference !== undefined) {
    updates.theme_preference = parsed.data.themePreference;
  }

  if (Object.keys(updates).length === 0) {
    return {
      ok: false,
      message: "No profile changes were provided.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", user.id)
    .select("id, full_name, avatar_url, theme_preference, created_at, updated_at")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: "Could not save your profile changes.",
    };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "Profile updated.",
    data: {
      id: String(data.id),
      full_name: typeof data.full_name === "string" ? data.full_name : null,
      avatar_url: typeof data.avatar_url === "string" ? data.avatar_url : null,
      theme_preference: toThemePreference(String(data.theme_preference)),
      created_at: String(data.created_at),
      updated_at: String(data.updated_at),
    },
  };
}