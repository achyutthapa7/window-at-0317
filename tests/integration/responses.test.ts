import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moments, releases, responses } from "@/server/db/schema";
import { createResponse, listResponses } from "@/server/responses/service";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
const at = new Date("2027-03-10T12:00:00Z"); // cycle 2027-03-10 is current

async function schedule(cycleDate: string, windowSlot: string) {
  const [m] = await db
    .insert(moments)
    .values({
      body: `Moment ${cycleDate}`,
      originalBody: "x",
      source: "editorial",
      status: "approved",
    })
    .returning({ id: moments.id });
  await db.insert(releases).values({ cycleDate, momentId: m!.id, windowSlot });
  return m!.id;
}

async function respond(
  momentId: string,
  body: string,
  status: "approved" | "pending" | "rejected" | "removed",
  approvedAt?: string,
) {
  await db.insert(responses).values({
    momentId,
    body,
    status,
    submitterHash: "hash-secret",
    approvedAt: approvedAt ? new Date(approvedAt) : status === "approved" ? new Date() : null,
  });
}

let current: string;
let archived: string;
let future: string;
beforeAll(async () => {
  db = await freshTestDatabase();
  archived = await schedule("2027-03-09", "WIN_F01_B01_A");
  current = await schedule("2027-03-10", "WIN_F02_B01_A");
  future = await schedule("2027-03-11", "WIN_F03_B01_A");
  for (let i = 1; i <= 4; i += 1)
    await respond(current, `Approved ${i}`, "approved", `2027-03-10T0${4 + i}:00:00Z`);
  await respond(current, "Pending secret", "pending");
  await respond(current, "Rejected secret", "rejected");
  await respond(archived, "Archived approved", "approved");
  await respond(future, "Future secret", "approved");
});
afterAll(async () => {
  await db.pool.end();
});

describe("listResponses", () => {
  it("returns three approved responses first, in approval order, with only id and body", async () => {
    const page = await listResponses(db, "2027-03-10", { at });
    expect(page!.responses.map((r) => r.body)).toEqual(["Approved 1", "Approved 2", "Approved 3"]);
    expect(page!.hasMore).toBe(true);
    expect(Object.keys(page!.responses[0]!).sort()).toEqual(["body", "id"]);
  });

  it("reveals the rest progressively and never includes unapproved responses", async () => {
    const page = await listResponses(db, "2027-03-10", { at, offset: 3, limit: 1 });
    expect(page).toEqual({
      responses: [expect.objectContaining({ body: "Approved 4" })],
      hasMore: false,
    });
    const all = JSON.stringify(await listResponses(db, "2027-03-10", { at, limit: 50 }));
    expect(all).not.toMatch(/secret/);
  });

  it("keeps approved responses visible on archived moments (Q5)", async () => {
    const page = await listResponses(db, "2027-03-09", { at });
    expect(page!.responses.map((r) => r.body)).toEqual(["Archived approved"]);
  });

  it("returns null alike for unreleased, unknown and malformed dates", async () => {
    expect(await listResponses(db, "2027-03-11", { at })).toBeNull();
    expect(await listResponses(db, "2027-04-01", { at })).toBeNull();
    expect(await listResponses(db, "not-a-date", { at })).toBeNull();
  });
});

describe("createResponse", () => {
  const input = (cycleDate: string) => ({
    cycleDate,
    body: "This stayed with me.",
    submitterHash: "h",
  });

  it("stores a pending response for the current moment only", async () => {
    expect(await createResponse(db, input("2027-03-10"), { at })).toBe("received");
    const [row] = await db
      .select()
      .from(responses)
      .where(eq(responses.body, "This stayed with me."));
    expect(row).toMatchObject({ status: "pending", momentId: current, approvedAt: null });
    expect((await listResponses(db, "2027-03-10", { at, limit: 5 }))!.responses).toHaveLength(4);
  });

  it("closes responses for archived moments and hides unreleased ones", async () => {
    expect(await createResponse(db, input("2027-03-09"), { at })).toBe("closed");
    expect(await createResponse(db, input("2027-03-11"), { at })).toBe("not_found");
    expect(await createResponse(db, input("nope"), { at })).toBe("not_found");
  });
});
