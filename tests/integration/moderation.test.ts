import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases, reports, responses } from "@/server/db/schema";
import {
  decideMoment,
  decideReport,
  decideResponse,
  editMoment,
  setReserve,
  setSource,
} from "@/server/moderation/service";
import { addCycleDays, cycleDateAt } from "@/shared/time/cycle";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
const actor = { id: "operator-1" };
let slot = 0;

beforeAll(async () => {
  db = await freshTestDatabase();
});
afterAll(async () => {
  await db.pool.end();
});

async function submission(status: "pending" | "approved" = "pending") {
  const [m] = await db
    .insert(moments)
    .values({
      body: "Original words",
      originalBody: "Original words",
      source: "submission",
      status,
      consentVersion: "v",
      consentAt: new Date(),
    })
    .returning({ id: moments.id });
  return m!.id;
}

async function schedule(momentId: string, offsetDays: number) {
  slot += 1;
  await db.insert(releases).values({
    cycleDate: addCycleDays(cycleDateAt(new Date()), offsetDays),
    momentId,
    windowSlot: `WIN_F${String(slot).padStart(2, "0")}_B01_A`,
  });
}

const events = (targetId: string) =>
  db.select().from(moderationEvents).where(eq(moderationEvents.targetId, targetId));
const statusOf = async (id: string) =>
  (await db.select().from(moments).where(eq(moments.id, id)))[0]!;

describe("moment decisions", () => {
  it("approve, with an audit row naming the actor", async () => {
    const id = await submission();
    expect(await decideMoment(db, actor, id, "approve")).toBe(true);
    expect((await statusOf(id)).status).toBe("approved");
    expect(await events(id)).toMatchObject([
      { actorId: "operator-1", action: "approve", fromStatus: "pending", toStatus: "approved" },
    ]);
  });

  it("request changes stores the note for the contributor", async () => {
    const id = await submission();
    expect(
      await decideMoment(db, actor, id, "request_changes", "Please remove the street name."),
    ).toBe(true);
    expect(await statusOf(id)).toMatchObject({
      status: "changes_requested",
      contributorNote: "Please remove the street name.",
    });
  });

  it("forbidden transitions write nothing", async () => {
    const id = await submission();
    expect(await decideMoment(db, actor, id, "remove")).toBe(false);
    expect((await statusOf(id)).status).toBe("pending");
    expect(await events(id)).toEqual([]);
  });

  it("holding an approved, scheduled moment withdraws its unreleased release", async () => {
    const id = await submission("approved");
    await schedule(id, 3);
    expect(await decideMoment(db, actor, id, "hold")).toBe(true);
    const [release] = await db.select().from(releases).where(eq(releases.momentId, id));
    expect(release!.withdrawnAt).not.toBeNull();
    expect((await events(release!.id)).map((e) => e.action)).toEqual(["withdraw"]);
  });

  it("a released moment cannot be held, only removed", async () => {
    const id = await submission("approved");
    await schedule(id, -2);
    expect(await decideMoment(db, actor, id, "hold")).toBe(false);
    expect(await decideMoment(db, actor, id, "remove")).toBe(true);
    expect((await statusOf(id)).status).toBe("removed");
  });

  it("light edits keep the original text", async () => {
    const id = await submission();
    expect(await editMoment(db, actor, id, { body: "Corrected words" })).toBe(true);
    expect(await statusOf(id)).toMatchObject({
      body: "Corrected words",
      originalBody: "Original words",
    });
    expect((await events(id)).map((e) => e.action)).toEqual(["edit"]);
  });

  it("reserve needs approval; labels never turn into 'submission'", async () => {
    const pending = await submission();
    expect(await setReserve(db, actor, pending, true)).toBe(false);
    const approved = await submission("approved");
    expect(await setReserve(db, actor, approved, true)).toBe(true);
    expect(await setSource(db, actor, approved, "fiction")).toBe(true);
    expect(await setSource(db, actor, approved, "submission")).toBe(false);
    expect((await statusOf(approved)).source).toBe("fiction");
  });
});

describe("responses and reports", () => {
  async function response(status: "pending" | "approved") {
    const momentId = await submission("approved");
    const [r] = await db
      .insert(responses)
      .values({
        momentId,
        body: "r",
        status,
        approvedAt: status === "approved" ? new Date() : null,
      })
      .returning({ id: responses.id });
    return r!.id;
  }

  it("approves pending responses and removes approved ones", async () => {
    const id = await response("pending");
    expect(await decideResponse(db, actor, id, "remove")).toBe(false);
    expect(await decideResponse(db, actor, id, "approve")).toBe(true);
    const [row] = await db.select().from(responses).where(eq(responses.id, id));
    expect(row!.approvedAt).not.toBeNull();
    expect(await decideResponse(db, actor, id, "remove")).toBe(true);
  });

  it("acting on a report removes the target in the same transaction", async () => {
    const target = await response("approved");
    const [report] = await db
      .insert(reports)
      .values({ targetType: "response", targetId: target, reason: "harmful" })
      .returning({ id: reports.id });
    expect(await decideReport(db, actor, report!.id, "action")).toBe(true);
    const [row] = await db.select().from(responses).where(eq(responses.id, target));
    expect(row!.status).toBe("removed");
    expect((await events(report!.id)).map((e) => e.action)).toEqual(["action"]);
    expect(await decideReport(db, actor, report!.id, "dismiss")).toBe(false);
  });

  it("dismissing leaves the target alone", async () => {
    const id = await submission("approved");
    const [report] = await db
      .insert(reports)
      .values({ targetType: "moment", targetId: id, reason: "other" })
      .returning({ id: reports.id });
    expect(await decideReport(db, actor, report!.id, "dismiss")).toBe(true);
    expect((await statusOf(id)).status).toBe("approved");
  });
});
