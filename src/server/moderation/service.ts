import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases, reports, responses } from "@/server/db/schema";
import {
  momentTransition,
  reportTransition,
  responseTransition,
  type MomentAction,
  type ReportAction,
  type ResponseAction,
} from "./transitions";

/**
 * Every operator state change, with its audit row in the same transaction
 * (CLAUDE.md). Returns false when the change is not allowed; nothing is written.
 */
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Actor = { id: string };

type Audit = {
  targetType: "moment" | "response" | "report" | "release";
  targetId: string;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  note?: string | null;
};

export const audit = (tx: Tx, actor: Actor, entry: Audit) =>
  tx.insert(moderationEvents).values({ actorId: actor.id, ...entry });

async function lockMoment(tx: Tx, id: string) {
  const [row] = await tx.select().from(moments).where(eq(moments.id, id)).for("update");
  return row ?? null;
}

async function activeRelease(tx: Tx, momentId: string) {
  const [row] = await tx
    .select({ id: releases.id, released: sql<boolean>`${releases.releaseAt} <= now()` })
    .from(releases)
    .where(and(eq(releases.momentId, momentId), isNull(releases.withdrawnAt)))
    .limit(1);
  return row ?? null;
}

export async function applyMoment(
  tx: Tx,
  actor: Actor,
  id: string,
  action: MomentAction,
  note?: string,
) {
  const moment = await lockMoment(tx, id);
  if (!moment) return false;
  const to = momentTransition(moment.status, action);
  if (!to) return false;
  if (moment.status === "approved" && to !== "removed") {
    // Leaving the approved pool: an unreleased schedule is withdrawn; a released one
    // can only be removed (or taken down with replacement in CP28).
    const release = await activeRelease(tx, id);
    if (release?.released) return false;
    if (release) {
      await tx.update(releases).set({ withdrawnAt: new Date() }).where(eq(releases.id, release.id));
      await audit(tx, actor, {
        targetType: "release",
        targetId: release.id,
        action: "withdraw",
        note: `moment ${action}`,
      });
    }
  }
  await tx
    .update(moments)
    .set({
      status: to,
      isReserve: to === "approved" ? moment.isReserve : false,
      contributorNote: action === "request_changes" ? (note ?? null) : moment.contributorNote,
      updatedAt: new Date(),
    })
    .where(eq(moments.id, id));
  await audit(tx, actor, {
    targetType: "moment",
    targetId: id,
    action,
    fromStatus: moment.status,
    toStatus: to,
    note: note ?? null,
  });
  return true;
}

export function decideMoment(
  database: Database,
  actor: Actor,
  id: string,
  action: MomentAction,
  note?: string,
) {
  return database.transaction((tx) => applyMoment(tx, actor, id, action, note));
}

/** Light edit (04 §4): the published text changes; `original_body` never does. */
export function editMoment(
  database: Database,
  actor: Actor,
  id: string,
  input: { title?: string; body: string },
) {
  return database.transaction(async (tx) => {
    const moment = await lockMoment(tx, id);
    if (!moment || moment.status === "removed" || moment.status === "withdrawn") return false;
    await tx
      .update(moments)
      .set({ title: input.title ?? null, body: input.body, updatedAt: new Date() })
      .where(eq(moments.id, id));
    await audit(tx, actor, {
      targetType: "moment",
      targetId: id,
      action: "edit",
      fromStatus: moment.status,
      toStatus: moment.status,
    });
    return true;
  });
}

export function setReserve(database: Database, actor: Actor, id: string, reserve: boolean) {
  return database.transaction(async (tx) => {
    const moment = await lockMoment(tx, id);
    if (!moment || moment.status !== "approved" || moment.isReserve === reserve) return false;
    await tx
      .update(moments)
      .set({ isReserve: reserve, updatedAt: new Date() })
      .where(eq(moments.id, id));
    await audit(tx, actor, {
      targetType: "moment",
      targetId: id,
      action: reserve ? "reserve" : "unreserve",
    });
    return true;
  });
}

/** Source label (04 §9). Never relabels editorial/fiction as a visitor submission. */
export function setSource(
  database: Database,
  actor: Actor,
  id: string,
  source: "submission" | "editorial" | "fiction",
) {
  return database.transaction(async (tx) => {
    const moment = await lockMoment(tx, id);
    if (!moment || moment.source === source) return false;
    if (source === "submission") return false;
    await tx.update(moments).set({ source, updatedAt: new Date() }).where(eq(moments.id, id));
    await audit(tx, actor, {
      targetType: "moment",
      targetId: id,
      action: "relabel",
      note: `${moment.source} → ${source}`,
    });
    return true;
  });
}

async function applyResponse(tx: Tx, actor: Actor, id: string, action: ResponseAction) {
  const [row] = await tx.select().from(responses).where(eq(responses.id, id)).for("update");
  if (!row) return false;
  const to = responseTransition(row.status, action);
  if (!to) return false;
  await tx
    .update(responses)
    .set({ status: to, approvedAt: to === "approved" ? new Date() : row.approvedAt })
    .where(eq(responses.id, id));
  await audit(tx, actor, {
    targetType: "response",
    targetId: id,
    action,
    fromStatus: row.status,
    toStatus: to,
  });
  return true;
}

export function decideResponse(
  database: Database,
  actor: Actor,
  id: string,
  action: ResponseAction,
) {
  return database.transaction((tx) => applyResponse(tx, actor, id, action));
}

/** Acting on a report removes its target in the same transaction. */
export function decideReport(database: Database, actor: Actor, id: string, action: ReportAction) {
  return database.transaction(async (tx) => {
    const [report] = await tx.select().from(reports).where(eq(reports.id, id)).for("update");
    if (!report) return false;
    const to = reportTransition(report.status, action);
    if (!to) return false;
    if (action === "action") {
      const removed =
        report.targetType === "moment"
          ? await applyMoment(tx, actor, report.targetId, "remove", "report actioned")
          : await applyResponse(tx, actor, report.targetId, "remove");
      if (!removed) {
        // Target already gone: still close the report, but say so in the audit.
        await audit(tx, actor, {
          targetType: "report",
          targetId: id,
          action: "target_already_removed",
        });
      }
    }
    await tx.update(reports).set({ status: to }).where(eq(reports.id, id));
    await audit(tx, actor, {
      targetType: "report",
      targetId: id,
      action,
      fromStatus: report.status,
      toStatus: to,
    });
    return true;
  });
}
