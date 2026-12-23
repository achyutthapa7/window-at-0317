import "server-only";
import { and, asc, eq, isNull, lte, ne, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { moments, releases, responses } from "@/server/db/schema";
import { cycleDateAt, isCycleDate } from "@/shared/time/cycle";
import { toPublicResponse, type ResponsePage } from "./dto";

type Clock = { at?: Date };

export const RESPONSE_PAGE_SIZE = 3;
const MAX_PAGE_SIZE = 5;

const nowSql = (at?: Date) => (at ? sql`${at.toISOString()}::timestamptz` : sql`now()`);

/** The moment behind a PUBLISHED release only; null for future, unknown, withdrawn, removed. */
async function publishedMoment(database: Database, cycleDate: string, at?: Date) {
  if (!isCycleDate(cycleDate)) return null;
  const [row] = await database
    .select({ momentId: moments.id, now: sql<Date>`${nowSql(at)}` })
    .from(releases)
    .innerJoin(moments, eq(moments.id, releases.momentId))
    .where(
      and(
        eq(releases.cycleDate, cycleDate),
        lte(releases.releaseAt, nowSql(at)),
        isNull(releases.withdrawnAt),
        ne(moments.status, "removed"),
      ),
    )
    .limit(1);
  return row ? { momentId: row.momentId, now: new Date(row.now) } : null;
}

/**
 * Approved responses for a published moment, oldest approval first (a fixed,
 * non-popularity order). Returns null when the moment is not public, so unknown
 * and unreleased dates are indistinguishable.
 */
export async function listResponses(
  database: Database,
  cycleDate: string,
  { offset = 0, limit = RESPONSE_PAGE_SIZE, at }: Clock & { offset?: number; limit?: number } = {},
): Promise<ResponsePage | null> {
  const moment = await publishedMoment(database, cycleDate, at);
  if (!moment) return null;
  const size = Math.min(Math.max(1, limit), MAX_PAGE_SIZE);
  const rows = await database
    .select({ id: responses.id, body: responses.body })
    .from(responses)
    .where(and(eq(responses.momentId, moment.momentId), eq(responses.status, "approved")))
    .orderBy(asc(responses.approvedAt), asc(responses.id))
    .offset(Math.max(0, offset))
    .limit(size + 1);
  return { responses: rows.slice(0, size).map(toPublicResponse), hasMore: rows.length > size };
}

export type CreateResponseResult = "received" | "closed" | "not_found";

/**
 * Q5 default: responses can be SUBMITTED only during the moment's own cycle.
 * Q6 default: everything is pre-moderated (status "pending").
 */
export async function createResponse(
  database: Database,
  input: { cycleDate: string; body: string; submitterHash: string },
  { at }: Clock = {},
): Promise<CreateResponseResult> {
  const moment = await publishedMoment(database, input.cycleDate, at);
  if (!moment) return "not_found";
  if (cycleDateAt(moment.now) !== input.cycleDate) return "closed";
  await database.insert(responses).values({
    momentId: moment.momentId,
    body: input.body,
    submitterHash: input.submitterHash,
    status: "pending",
  });
  return "received";
}
