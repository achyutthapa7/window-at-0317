import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { releases, reports, responses } from "@/server/db/schema";
import { getPublishedMomentRef } from "@/server/release/service";

type Clock = { at?: Date };

export type ReportInput = {
  targetType: "moment" | "response";
  /** A cycle date for moments; a public response id for responses. */
  targetId: string;
  reason: "privacy" | "harmful" | "illegal" | "other";
  note?: string;
  reporterHash: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Internal id of a PUBLIC target: a published moment, or an approved response on one. */
async function resolveTarget(
  database: Database,
  input: Pick<ReportInput, "targetType" | "targetId">,
  at?: Date,
): Promise<string | null> {
  if (input.targetType === "moment") {
    return (await getPublishedMomentRef(database, input.targetId, { at }))?.momentId ?? null;
  }
  if (!UUID.test(input.targetId)) return null;
  const [row] = await database
    .select({ momentId: responses.momentId })
    .from(responses)
    .where(and(eq(responses.id, input.targetId), eq(responses.status, "approved")))
    .limit(1);
  if (!row) return null;
  // The response's moment must itself still be public (not removed or withdrawn).
  const [release] = await database
    .select({ cycleDate: releases.cycleDate })
    .from(releases)
    .where(and(eq(releases.momentId, row.momentId), isNull(releases.withdrawnAt)))
    .limit(1);
  const cycleDate = release?.cycleDate;
  if (!cycleDate || !(await getPublishedMomentRef(database, cycleDate, { at }))) return null;
  return input.targetId;
}

/**
 * Stores a private report for operators (CP27 queue). Only public targets can be
 * reported. The caller shows the same calm confirmation either way, so a report
 * reveals nothing about what exists.
 */
export async function createReport(
  database: Database,
  input: ReportInput,
  { at }: Clock = {},
): Promise<"received" | "ignored"> {
  const targetId = await resolveTarget(database, input, at);
  if (!targetId) return "ignored";
  await database.insert(reports).values({
    targetType: input.targetType,
    targetId,
    reason: input.reason,
    note: input.note ?? null,
    reporterHash: input.reporterHash,
  });
  return "received";
}
