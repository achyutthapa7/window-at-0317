/**
 * THE release-time module. The only place in application code that knows the daily
 * release happens at 03:17 UTC (the database mirrors it in releases.release_at; a
 * test cross-checks both). Pure and isomorphic: never reads the clock itself;
 * callers pass the authoritative instant (server/DB time).
 *
 * A "cycle date" is the UTC calendar date of a release, as "YYYY-MM-DD".
 * The cycle for date D runs from D 03:17:00.000Z (inclusive) to D+1 03:17:00.000Z.
 */

export const RELEASE_HOUR_UTC = 3;
export const RELEASE_MINUTE_UTC = 17;
/** Human label for the canonical time. */
export const RELEASE_TIME_LABEL = "03:17 UTC";

const OFFSET_MS = (RELEASE_HOUR_UTC * 60 + RELEASE_MINUTE_UTC) * 60_000;
const DAY_MS = 86_400_000;
const CYCLE_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type CycleDate = string;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2027-02-30). */
export function isCycleDate(value: string): value is CycleDate {
  const match = CYCLE_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function toCycleDate(epochMs: number): CycleDate {
  return new Date(epochMs).toISOString().slice(0, 10);
}

function assertCycleDate(value: string): asserts value is CycleDate {
  if (!isCycleDate(value)) throw new RangeError(`Invalid cycle date: ${value}`);
}

/** The cycle that is current at `instant`. */
export function cycleDateAt(instant: Date): CycleDate {
  const ms = instant.getTime();
  if (Number.isNaN(ms)) throw new RangeError("Invalid instant");
  return toCycleDate(ms - OFFSET_MS);
}

/** The instant cycle `cycleDate` opens: cycleDate at 03:17:00.000Z. */
export function releaseInstantFor(cycleDate: CycleDate): Date {
  assertCycleDate(cycleDate);
  return new Date(Date.parse(`${cycleDate}T00:00:00.000Z`) + OFFSET_MS);
}

/** Shift a cycle date by whole days. */
export function addCycleDays(cycleDate: CycleDate, days: number): CycleDate {
  assertCycleDate(cycleDate);
  return toCycleDate(Date.parse(`${cycleDate}T00:00:00.000Z`) + days * DAY_MS);
}

/** The next release strictly after `instant`. */
export function nextReleaseAfter(instant: Date): Date {
  return releaseInstantFor(addCycleDays(cycleDateAt(instant), 1));
}

/** Whether cycle `cycleDate` has opened by `instant`. */
export function isReleased(cycleDate: CycleDate, instant: Date): boolean {
  return releaseInstantFor(cycleDate).getTime() <= instant.getTime();
}
