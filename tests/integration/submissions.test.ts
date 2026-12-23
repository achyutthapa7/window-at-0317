import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases } from "@/server/db/schema";
import { hashReceiptCode } from "@/server/abuse/hashing";
import {
  createSubmission,
  receiptStatus,
  resubmitSubmission,
  withdrawSubmission,
} from "@/server/moments/submissions";
import { receiptCodeSchema } from "@/shared/schemas/submissions";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
beforeAll(async () => {
  db = await freshTestDatabase();
});
afterAll(async () => {
  await db.pool.end();
});

const body = "A real enough moment for testing purposes. ".repeat(6).trim();

async function submit() {
  const { receipt } = await createSubmission(db, { body, submitterHash: "h" });
  const code = receiptCodeSchema.parse(receipt);
  const [row] = await db
    .select()
    .from(moments)
    .where(eq(moments.receiptHash, hashReceiptCode(code)));
  return { code, receipt, id: row!.id };
}

describe("createSubmission", () => {
  it("stores a pending submission with consent, never the receipt code itself", async () => {
    const { receipt, id } = await submit();
    expect(receipt).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/);
    const [row] = await db.select().from(moments).where(eq(moments.id, id));
    expect(row).toMatchObject({ status: "pending", source: "submission", originalBody: body });
    expect(row!.consentVersion).toBeTruthy();
    expect(JSON.stringify(row)).not.toContain(receipt.replaceAll("-", ""));
  });
});

describe("receipt lifecycle", () => {
  it("reports waiting, then lets the contributor withdraw", async () => {
    const { code, id } = await submit();
    expect(await receiptStatus(db, code)).toEqual({ kind: "waiting" });
    expect(await withdrawSubmission(db, code)).toBe(true);
    expect(await receiptStatus(db, code)).toEqual({ kind: "withdrawn" });
    const events = await db
      .select()
      .from(moderationEvents)
      .where(eq(moderationEvents.targetId, id));
    expect(events.map((e) => e.action)).toEqual(["withdraw"]);
  });

  it("shows an editor's note and accepts a revision back into review", async () => {
    const { code, id } = await submit();
    await db
      .update(moments)
      .set({ status: "changes_requested", contributorNote: "Please remove the street name." })
      .where(eq(moments.id, id));
    expect(await receiptStatus(db, code)).toMatchObject({
      kind: "changes_requested",
      note: "Please remove the street name.",
    });
    expect(await resubmitSubmission(db, code, { body: `${body} Revised.` })).toBe(true);
    const [row] = await db.select().from(moments).where(eq(moments.id, id));
    expect(row).toMatchObject({ status: "pending", contributorNote: null });
    expect(await resubmitSubmission(db, code, { body })).toBe(false); // only when changes requested
  });

  it("withdrawing a scheduled, unreleased moment also withdraws its window", async () => {
    const { code, id } = await submit();
    await db.update(moments).set({ status: "approved" }).where(eq(moments.id, id));
    await db
      .insert(releases)
      .values({ cycleDate: "2099-01-01", momentId: id, windowSlot: "WIN_F01_B01_A" });
    expect(await receiptStatus(db, code)).toEqual({ kind: "selected" });
    expect(await withdrawSubmission(db, code)).toBe(true);
    const [release] = await db.select().from(releases).where(eq(releases.momentId, id));
    expect(release!.withdrawnAt).not.toBeNull();
  });

  it("cannot withdraw after publication, and reports where to read it", async () => {
    const { code, id } = await submit();
    await db.update(moments).set({ status: "approved" }).where(eq(moments.id, id));
    await db
      .insert(releases)
      .values({ cycleDate: "2020-01-01", momentId: id, windowSlot: "WIN_F01_B02_A" });
    expect(await receiptStatus(db, code)).toEqual({ kind: "published", cycleDate: "2020-01-01" });
    expect(await withdrawSubmission(db, code)).toBe(false);
  });

  it("unknown codes reveal nothing", async () => {
    expect(await receiptStatus(db, "AAAAAAAAAAAAAAAA")).toBeNull();
    expect(await withdrawSubmission(db, "AAAAAAAAAAAAAAAA")).toBe(false);
  });
});
