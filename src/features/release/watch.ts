/**
 * Pure timing logic for the live release (architecture §4.4). The client clock is
 * used ONLY to count down for display; a release is shown only after the server
 * reports a new cycle.
 */

/** serverNow − client midpoint of the request, i.e. add this to Date.now() for server time. */
export function clockOffset(
  serverNowMs: number,
  requestStartMs: number,
  requestEndMs: number,
): number {
  return serverNowMs - (requestStartMs + requestEndMs) / 2;
}

export function msUntil(targetMs: number, offsetMs: number, clientNowMs: number): number {
  return targetMs - (clientNowMs + offsetMs);
}

/** Random 0–20 s spread so not every visitor asks at the same instant (R5). */
export function releaseJitterMs(random: () => number = Math.random): number {
  return Math.floor(random() * 20_000);
}

/** Retry delays while the server still reports the old cycle: 5, 10, 20, 40, 60, 60… s. */
export function backoffMs(attempt: number): number {
  return Math.min(60_000, 5_000 * 2 ** attempt);
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "opening now";
  const minutes = Math.ceil(ms / 60_000);
  if (minutes <= 1) return "in less than a minute";
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `in ${hours} h` : `in ${hours} h ${rest} min`;
}

/** "09:02" in the visitor's own time zone; always presented labelled as local time. */
export function formatLocalTime(instantMs: number, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(instantMs);
}
