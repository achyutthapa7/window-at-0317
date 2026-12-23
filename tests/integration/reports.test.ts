import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moments, releases, reports, responses } from "@/server/db/schema";
import { createReport } from "@/server/reports/service";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
const at = new Date("2027-05-02T12:00:00Z");
let approvedResponse: string;
let pendingResponse: string;
let futureResponse: string;

async function schedule(cycleDate: string, slot: string) {
  const [m] = await db
    .insert(moments)
    .values({ body: "x", originalBody: "x", source: "editorial", status: "approved" })
    .returning({ id: moments.id });
  await db.insert(releases).values({ cycleDate, momentId: m!.id, windowSlot: slot });
  return m!.id;
}

async function respond(momentId: string, status: "approved" | "pending") {
  const [r] = await db
    .insert(responses)
    .values({ momentId, body: "r", status, approvedAt: status === "approved" ? new Date() : null })
    .returning({ id: responses.id });
  return r!.id;
}

beforeAll(async () => {
  db = await freshTestDatabase();
  const current = await schedule("2027-05-02", "WIN_F01_B01_A");
  const future = await schedule("2027-05-03", "WIN_F02_B01_A");
  approvedResponse = await respond(current, "approved");
  pendingResponse = await respond(current, "pending");
  futureResponse = await respond(future, "approved");
});
afterAll(async () => {
  await db.pool.end();
});

const base = { reason: "privacy" as const, reporterHash: "reporter-hash" };

describe("createReport", () => {
  it("stores an open report on a published moment by its internal id", async () => {
    expect(
      await createReport(
        db,
        { ...base, targetType: "moment", targetId: "2027-05-02", note: "n" },
        { at },
      ),
    ).toBe("received");
    const rows = await db.select().from(reports).where(eq(reports.targetType, "moment"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "open", reason: "privacy", note: "n" });
  });

  it("stores a report on an approved response", async () => {
    expect(
      await createReport(
        db,
        { ...base, targetType: "response", targetId: approvedResponse },
        { at },
      ),
    ).toBe("received");
    const [row] = await db.select().from(reports).where(eq(reports.targetId, approvedResponse));
    expect(row).toMatchObject({ targetType: "response", note: null });
  });

  it("ignores targets that are not public", async () => {
    for (const target of [
      { targetType: "moment" as const, targetId: "2027-05-03" },
      { targetType: "moment" as const, targetId: "garbage" },
      { targetType: "response" as const, targetId: pendingResponse },
      { targetType: "response" as const, targetId: futureResponse },
      { targetType: "response" as const, targetId: "not-a-uuid" },
    ]) {
      expect(await createReport(db, { ...base, ...target }, { at })).toBe("ignored");
    }
    expect(await db.select().from(reports)).toHaveLength(2);
  });
});
