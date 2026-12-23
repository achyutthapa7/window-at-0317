import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases, reports, responses, user } from "@/server/db/schema";
import type { MomentStatus } from "./transitions";

/** Operator-only read models. Never import from public pages or DTOs. */

export const REVIEW_STATUSES: MomentStatus[] = ["pending", "in_review", "held"];

export async function listMoments(database: Database, statuses: MomentStatus[]) {
  return database
    .select({
      id: moments.id,
      title: moments.title,
      body: moments.body,
      status: moments.status,
      source: moments.source,
      isReserve: moments.isReserve,
      submittedAt: moments.submittedAt,
    })
    .from(moments)
    .where(inArray(moments.status, statuses))
    .orderBy(asc(moments.submittedAt))
    .limit(100);
}

export async function getMomentForReview(database: Database, id: string) {
  const [moment] = await database.select().from(moments).where(eq(moments.id, id)).limit(1);
  if (!moment) return null;
  const [release] = await database
    .select({
      cycleDate: releases.cycleDate,
      windowSlot: releases.windowSlot,
      released: sql<boolean>`${releases.releaseAt} <= now()`,
    })
    .from(releases)
    .where(and(eq(releases.momentId, id), isNull(releases.withdrawnAt)))
    .limit(1);
  const history = await auditFor(database, id);
  return { moment, release: release ?? null, history };
}

export async function listPendingResponses(database: Database) {
  return database
    .select({
      id: responses.id,
      body: responses.body,
      submittedAt: responses.submittedAt,
      cycleDate: releases.cycleDate,
    })
    .from(responses)
    .leftJoin(
      releases,
      and(eq(releases.momentId, responses.momentId), isNull(releases.withdrawnAt)),
    )
    .where(eq(responses.status, "pending"))
    .orderBy(asc(responses.submittedAt))
    .limit(100);
}

export async function listOpenReports(database: Database) {
  const rows = await database
    .select()
    .from(reports)
    .where(eq(reports.status, "open"))
    .orderBy(asc(reports.createdAt))
    .limit(100);
  const momentIds = rows.filter((r) => r.targetType === "moment").map((r) => r.targetId);
  const responseIds = rows.filter((r) => r.targetType === "response").map((r) => r.targetId);
  const momentText = momentIds.length
    ? await database
        .select({ id: moments.id, text: moments.body })
        .from(moments)
        .where(inArray(moments.id, momentIds))
    : [];
  const responseText = responseIds.length
    ? await database
        .select({ id: responses.id, text: responses.body })
        .from(responses)
        .where(inArray(responses.id, responseIds))
    : [];
  const text = new Map([...momentText, ...responseText].map((t) => [t.id, t.text]));
  return rows.map((r) => ({ ...r, targetText: text.get(r.targetId) ?? null }));
}

const actorColumns = {
  id: moderationEvents.id,
  createdAt: moderationEvents.createdAt,
  actor: sql<string>`coalesce(${user.email}, ${moderationEvents.actorId})`,
  targetType: moderationEvents.targetType,
  targetId: moderationEvents.targetId,
  action: moderationEvents.action,
  fromStatus: moderationEvents.fromStatus,
  toStatus: moderationEvents.toStatus,
  note: moderationEvents.note,
};

function auditFor(database: Database, targetId: string) {
  return database
    .select(actorColumns)
    .from(moderationEvents)
    .leftJoin(user, eq(user.id, moderationEvents.actorId))
    .where(eq(moderationEvents.targetId, targetId))
    .orderBy(asc(moderationEvents.createdAt));
}

export function listAudit(database: Database, { limit = 100, offset = 0 } = {}) {
  return database
    .select(actorColumns)
    .from(moderationEvents)
    .leftJoin(user, eq(user.id, moderationEvents.actorId))
    .orderBy(desc(moderationEvents.createdAt))
    .limit(limit)
    .offset(offset);
}

/** Approved moments with no active release: what can be scheduled. */
export async function listSchedulable(database: Database) {
  return database
    .select({
      id: moments.id,
      title: moments.title,
      body: moments.body,
      isReserve: moments.isReserve,
    })
    .from(moments)
    .leftJoin(releases, and(eq(releases.momentId, moments.id), isNull(releases.withdrawnAt)))
    .where(and(eq(moments.status, "approved"), isNull(releases.id)))
    .orderBy(asc(moments.updatedAt))
    .limit(200);
}
