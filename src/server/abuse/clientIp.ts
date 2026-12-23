import "server-only";

/**
 * Best-effort client IP from proxy headers (the hosting edge sets x-forwarded-for).
 * Used only to derive a rotating hash; never stored or logged.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
