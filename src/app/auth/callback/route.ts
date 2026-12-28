import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSafeNextPath } from "@/lib/auth/redirects";

const ALLOWED_OTP_TYPES = new Set<string>([
  "signup",
  "email",
  "recovery",
  "email_change",
]);

function isAllowedOtpType(value: string): value is EmailOtpType {
  return ALLOWED_OTP_TYPES.has(value);
}

function getRedirectOrigin(requestUrl: URL): string {
  if (process.env.NODE_ENV === "development") {
    return requestUrl.origin;
  }

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredSiteUrl) {
    try {
      const parsed = new URL(configuredSiteUrl);
      if (parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Fall back to requestUrl.origin
    }
  }

  return requestUrl.origin;
}

function redirectWithNoStore(target: URL): NextResponse {
  const response = NextResponse.redirect(target);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = getRedirectOrigin(requestUrl);
  const oauthError = requestUrl.searchParams.get("error");
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");

  const fallbackPath = type === "recovery" ? "/reset-password" : "/dashboard";
  const nextPath = getSafeNextPath(
    requestUrl.searchParams.get("next"),
    fallbackPath
  );

  if (oauthError) {
    return redirectWithNoStore(
      new URL("/login?error=auth_callback_failed", origin)
    );
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return redirectWithNoStore(new URL(nextPath, origin));
    }
  }

  if (tokenHash && type && isAllowedOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return redirectWithNoStore(new URL(nextPath, origin));
    }
  }

  return redirectWithNoStore(
    new URL("/login?error=auth_callback_failed", origin)
  );
}