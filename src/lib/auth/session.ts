import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRecord, ThemePreference } from "@/lib/auth/types";

const THEME_VALUES = new Set<string>(["system", "light", "dark"]);

function toThemePreference(value: string): ThemePreference {
  return THEME_VALUES.has(value) ? (value as ThemePreference) : "system";
}

/**
 * Verifies the user against Supabase Auth (catches revoked sessions).
 * Returns null when unauthenticated.
 */
export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

/**
 * Page / Server Component guard: redirects unauthenticated visitors to /login.
 */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/**
 * Loads the signed-in user's profile with explicit column selection.
 */
export async function getCurrentProfile(): Promise<ProfileRecord | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, theme_preference, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: String(data.id),
    full_name: typeof data.full_name === "string" ? data.full_name : null,
    avatar_url: typeof data.avatar_url === "string" ? data.avatar_url : null,
    theme_preference: toThemePreference(String(data.theme_preference)),
    created_at: String(data.created_at),
    updated_at: String(data.updated_at),
  };
}