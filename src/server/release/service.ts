import "server-only";
import { and, desc, eq, isNull, lte, ne, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { moments, releases } from "@/server/db/schema";
import {
  toPreview,
  toPublicMoment,
  type ArchiveEntry,
  type PublicMoment,
} from "@/server/moments/dto";
import { cycleDateAt, isCycleDate, nextReleaseAfter, type CycleDate } from "@/shared/time/cycle";

/**
 * Release state is DERIVED at read time from the schedule and the database clock
 * (architecture §4.2). Every public query filters release_at <= now and excludes
 * withdrawn releases and removed moments, so unreleased content can never leave here.
 *
 * `at` exists for tests only: production callers omit it so Postgres now() decides.
 */
type Clock = { at?: Date };

export type ReleaseState =
  | {
      state: "open";
      cycleDate: CycleDate;
      moment: PublicMoment;
      serverNow: string;
      nextReleaseAt: string;
    }
  | {
      state: "holding";
      cycleDate: CycleDate;
      moment: null;
      serverNow: string;
      nextReleaseAt: string;
    };

function nowSql(at?: Date): SQL {
  return at ? sql`${at.toISOString()}::timestamptz` : sql`now()`;
}

const published = (at?: Date) =>
  and(
    lte(releases.releaseAt, nowSql(at)),
    isNull(releases.withdrawnAt),
    ne(moments.status, "removed"),
  );

const publishedColumns = {
  cycleDate: releases.cycleDate,
  releaseAt: releases.releaseAt,
  windowSlot: releases.windowSlot,
  title: moments.title,
  body: moments.body,
  source: moments.source,
};

async function databaseNow(database: Database, at?: Date): Promise<Date> {
  if (at) return at;
  const { rows } = await database.pool.query<{ now: Date }>("select now() as now");
  return rows[0]!.now;
}

export async function getCurrentRelease(
  database: Database,
  { at }: Clock = {},
): Promise<ReleaseState> {
  const now = await databaseNow(database, at);
  const cycleDate = cycleDateAt(now);
  const timing = {
    serverNow: now.toISOString(),
    nextReleaseAt: nextReleaseAfter(now).toISOString(),
  };

  const [row] = await database
    .select(publishedColumns)
    .from(releases)
    .innerJoin(moments, eq(moments.id, releases.momentId))
    .where(and(published(now), eq(releases.cycleDate, cycleDate)))
    .limit(1);

  // Q3 default: if today's cycle has nothing published, show an explicit holding
  // state. Never fall back to inventing or re-showing content silently.
  if (!row) return { state: "holding", cycleDate, moment: null, ...timing };
  return { state: "open", cycleDate, moment: toPublicMoment(row), ...timing };
}

export type MomentLookup = { moment: PublicMoment; isCurrent: boolean } | null;

/** A published moment by cycle date. Unknown, future, withdrawn and removed all return null. */
export async function getMomentByCycleDate(
  database: Database,
  cycleDate: string,
  { at }: Clock = {},
): Promise<MomentLookup> {
  if (!isCycleDate(cycleDate)) return null;
  const now = await databaseNow(database, at);
  const [row] = await database
    .select(publishedColumns)
    .from(releases)
    .innerJoin(moments, eq(moments.id, releases.momentId))
    .where(and(published(now), eq(releases.cycleDate, cycleDate)))
    .limit(1);
  if (!row) return null;
  return { moment: toPublicMoment(row), isCurrent: cycleDate === cycleDateAt(now) };
}

/** Published moments before the current cycle, newest first. */
export async function getArchive(database: Database, { at }: Clock = {}): Promise<ArchiveEntry[]> {
  const now = await databaseNow(database, at);
  const rows = await database
    .select(publishedColumns)
    .from(releases)
    .innerJoin(moments, eq(moments.id, releases.momentId))
    .where(and(published(now), sql`${releases.cycleDate} < ${cycleDateAt(now)}`))
    .orderBy(desc(releases.cycleDate));
  return rows.map((row) => ({
    cycleDate: row.cycleDate,
    windowSlot: row.windowSlot,
    preview: toPreview(row.title, row.body),
    source: row.source,
  }));
}

/**
 * Internal id of the moment behind a PUBLISHED release, with the DB clock reading.
 * For server-side joins (responses, reports) only: the id never leaves the server.
 */
export async function getPublishedMomentRef(
  database: Database,
  cycleDate: string,
  { at }: Clock = {},
): Promise<{ momentId: string; now: Date } | null> {
  if (!isCycleDate(cycleDate)) return null;
  const now = await databaseNow(database, at);
  const [row] = await database
    .select({ momentId: moments.id })
    .from(releases)
    .innerJoin(moments, eq(moments.id, releases.momentId))
    .where(and(published(now), eq(releases.cycleDate, cycleDate)))
    .limit(1);
  return row ? { momentId: row.momentId, now } : null;
}
