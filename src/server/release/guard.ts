import "server-only";
import { sql } from "drizzle-orm";
import { sendAlert } from "@/server/alerts";
import type { Database } from "@/server/db/client";
import { getCurrentRelease } from "./service";
import { getSchedule, scheduleMoment, topReserveId } from "./schedule";
import { prune } from "./prune";
import { releaseInstantFor } from "@/shared/time/cycle";

/** The actor written to the audit trail for automatic fills. */
export const GUARD_ACTOR = { id: "system:release-guard" };
const FILL_WINDOW_MS = 6 * 60 * 60 * 1000;
const SELF_CHECK_WINDOW_MS = 2 * 60 * 60 * 1000;

export type GuardReport = {
  serverNow: string;
  emptyCycles: string[];
  filled: string | null;
  current: "open" | "holding";
  alerts: string[];
  pruned: Awaited<ReturnType<typeof prune>>;
};

/**
 * Release guard (architecture §4.5). Idempotent: it only ever fills an EMPTY next
 * cycle (a unique index forbids two active releases per cycle), so running it twice
 * or missing a run cannot double-publish or publish early.
 */
export async function runGuard(
  database: Database,
  { at, alert = sendAlert }: { at?: Date; alert?: typeof sendAlert } = {},
): Promise<GuardReport> {
  const now = at ?? (await database.execute<{ now: Date }>(sql`select now() as now`)).rows[0]!.now;
  const nowDate = new Date(now);
  const alerts: string[] = [];

  const week = await getSchedule(database, { days: 7, at: nowDate });
  const nextCycle = week[0]!;
  let filled: string | null = null;
  const dueSoon =
    releaseInstantFor(nextCycle.cycleDate).getTime() - nowDate.getTime() <= FILL_WINDOW_MS;
  if (!nextCycle.entry && dueSoon) {
    const reserve = await topReserveId(database);
    if (
      reserve &&
      (await scheduleMoment(database, GUARD_ACTOR, reserve, nextCycle.cycleDate, { at })) === "ok"
    ) {
      filled = nextCycle.cycleDate;
      alerts.push(`${nextCycle.cycleDate} was empty and was filled from the reserve.`);
    } else {
      alerts.push(
        `${nextCycle.cycleDate} is empty and the reserve is empty: it will open in the holding state.`,
      );
    }
  }
  const stillEmpty = week.filter((d) => !d.entry && d.cycleDate !== filled).map((d) => d.cycleDate);
  if (stillEmpty.length > 0)
    alerts.push(`Empty cycles in the next 7 days: ${stillEmpty.join(", ")}.`);

  // Post-release self-check through the PUBLIC read path.
  const current = await getCurrentRelease(database, { at: nowDate });
  const sinceRelease = nowDate.getTime() - releaseInstantFor(current.cycleDate).getTime();
  if (current.state === "holding" && sinceRelease < SELF_CHECK_WINDOW_MS) {
    alerts.push(`Today's window (${current.cycleDate}) is in the holding state.`);
  }

  const pruned = await prune(database, at);
  await alert(alerts);
  return {
    serverNow: nowDate.toISOString(),
    emptyCycles: stillEmpty,
    filled,
    current: current.state,
    alerts,
    pruned,
  };
}
