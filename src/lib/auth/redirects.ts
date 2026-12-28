const DEFAULT_REDIRECT = "/dashboard";

/**
 * Ensures post-auth redirect targets stay on same-origin relative paths
 * and cannot be abused for open-redirect attacks.
 */
export function getSafeNextPath(
  input: unknown,
  fallback: string = DEFAULT_REDIRECT
): string {
  if (typeof input !== "string" || input.length === 0) {
    return fallback;
  }

  // Reject protocol-relative URLs, backslashes, non-relative paths, and control chars
  if (
    !input.startsWith("/") ||
    input.startsWith("//") ||
    input.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(input)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(input, "http://localhost");
    if (
      parsed.origin !== "http://localhost" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//") ||
      parsed.pathname === "/auth/callback"
    ) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}