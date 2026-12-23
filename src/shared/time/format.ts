import { releaseInstantFor, type CycleDate } from "./cycle";

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "14 January 2027": the cycle's UTC calendar date, identical for every visitor. */
export function formatCycleDate(cycleDate: CycleDate): string {
  return longDate.format(releaseInstantFor(cycleDate));
}
