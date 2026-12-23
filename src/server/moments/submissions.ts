import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases } from "@/server/db/schema";
import { hashReceiptCode, newReceiptCode } from "@/server/abuse/hashing";
import { CONSENT_VERSION } from "@/shared/schemas/submissions";

/** Contributor-facing status. Deliberately coarse: no dates of unreleased windows. */
export type ReceiptStatus =
  | { kind: "waiting" }
  | { kind: "changes_requested"; note: string | null; body: string }
  | { kind: "approved" }
  | { kind: "selected" }
  | { kind: "published"; cycleDate: string }
  | { kind: "not_selected" }
  | { kind: "withdrawn" }
  | { kind: "removed" };

export async function createSubmission(
  database: Database,
  input: { title?: string; body: string; submitterHash: string },
): Promise<{ receipt: string }> {
  const { code, display } = newReceiptCode();
  await database.insert(moments).values({
    title: input.title ?? null,
    body: input.body,
    originalBody: input.body,
    source: "submission",
    status: "pending",
    consentVersion: CONSENT_VERSION,
    consentAt: new Date(),
    receiptHash: hashReceiptCode(code),
    submitterHash: input.submitterHash,
  });
  return { receipt: display };
}

async function findByReceipt(database: Database, code: string) {
  const [moment] = await database
    .select()
    .from(moments)
    .where(and(eq(moments.receiptHash, hashReceiptCode(code)), eq(moments.source, "submission")))
    .limit(1);
  if (!moment) return null;
  const [release] = await database
    .select({
      id: releases.id,
      cycleDate: releases.cycleDate,
      released: sql<boolean>`${releases.releaseAt} <= now()`,
    })
    .from(releases)
    .where(and(eq(releases.momentId, moment.id), isNull(releases.withdrawnAt)))
    .limit(1);
  return { moment, release: release ?? null };
}

export async function receiptStatus(
  database: Database,
  code: string,
): Promise<ReceiptStatus | null> {
  const found = await findByReceipt(database, code);
  if (!found) return null;
  const { moment, release } = found;
  switch (moment.status) {
    case "pending":
    case "in_review":
    case "held":
      return { kind: "waiting" };
    case "changes_requested":
      return { kind: "changes_requested", note: moment.contributorNote, body: moment.body };
    case "approved":
      if (release?.released) return { kind: "published", cycleDate: release.cycleDate };
      return release ? { kind: "selected" } : { kind: "approved" };
    case "rejected":
      return { kind: "not_selected" };
    case "withdrawn":
      return { kind: "withdrawn" };
    case "removed":
      return { kind: "removed" };
  }
}

/** Withdraw before publication. Also withdraws a scheduled (unreleased) window. */
export async function withdrawSubmission(database: Database, code: string): Promise<boolean> {
  return database.transaction(async (tx) => {
    const found = await findByReceipt(tx as unknown as Database, code);
    if (!found) return false;
    const { moment, release } = found;
    const withdrawable = ["pending", "in_review", "held", "changes_requested", "approved"];
    if (!withdrawable.includes(moment.status) || release?.released) return false;
    if (release) {
      await tx.update(releases).set({ withdrawnAt: new Date() }).where(eq(releases.id, release.id));
    }
    await tx
      .update(moments)
      .set({ status: "withdrawn", isReserve: false, updatedAt: new Date() })
      .where(eq(moments.id, moment.id));
    await tx.insert(moderationEvents).values({
      actorId: "contributor",
      targetType: "moment",
      targetId: moment.id,
      action: "withdraw",
      fromStatus: moment.status,
      toStatus: "withdrawn",
    });
    return true;
  });
}

/** Resubmit after an editor requested changes; goes back to the review queue. */
export async function resubmitSubmission(
  database: Database,
  code: string,
  input: { title?: string; body: string },
): Promise<boolean> {
  return database.transaction(async (tx) => {
    const found = await findByReceipt(tx as unknown as Database, code);
    if (!found || found.moment.status !== "changes_requested") return false;
    await tx
      .update(moments)
      .set({
        title: input.title ?? null,
        body: input.body,
        originalBody: input.body,
        status: "pending",
        contributorNote: null,
        updatedAt: new Date(),
      })
      .where(eq(moments.id, found.moment.id));
    await tx.insert(moderationEvents).values({
      actorId: "contributor",
      targetType: "moment",
      targetId: found.moment.id,
      action: "resubmit",
      fromStatus: "changes_requested",
      toStatus: "pending",
    });
    return true;
  });
}
