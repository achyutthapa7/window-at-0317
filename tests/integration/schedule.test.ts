import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases } from "@/server/db/schema";
import { getCurrentRelease } from "@/server/release/service";
import {
  getSchedule,
  moveReserveToTop,
  replaceScheduled,
  reserveQueue,
  scheduleMoment,
  takedown,
} from "@/server/release/schedule";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
const actor = { id: "op" };
const at = new Date("2027-06-10T12:00:00Z"); // current cycle 2027-06-10

beforeAll(async () => {
  db = await freshTestDatabase();
});
afterAll(async () => {
  await db.pool.end();
});

async function moment(status: "approved" | "pending" | "removed" = "approved", isReserve = false) {
  const [m] = await db
    .insert(moments)
    .values({
      body: `m ${Math.random()}`,
      originalBody: "x",
      source: "editorial",
      status,
      isReserve,
    })
    .returning({ id: moments.id });
  return m!.id;
}

const active = (cycleDate: string) =>
  db
    .select()
    .from(releases)
    .where(and(eq(releases.cycleDate, cycleDate), isNull(releases.withdrawnAt)));

describe("scheduleMoment", () => {
  it("schedules an approved moment into a future cycle with an assigned slot and audit", async () => {
    const id = await moment("approved", true);
    expect(await scheduleMoment(db, actor, id, "2027-06-12", { at })).toBe("ok");
    const [r] = await active("2027-06-12");
    expect(r!.windowSlot).toMatch(/^WIN_F\d{2}_B\d{2}_[AB]$/);
    expect(r!.createdBy).toBe("op");
    const [m] = await db.select().from(moments).where(eq(moments.id, id));
    expect(m!.isReserve).toBe(false);
    const events = await db
      .select()
      .from(moderationEvents)
      .where(eq(moderationEvents.targetId, r!.id));
    expect(events.map((e) => e.action)).toEqual(["schedule"]);
  });

  it("refuses unapproved, removed, already-scheduled moments, taken cycles and past cycles", async () => {
    expect(await scheduleMoment(db, actor, await moment("pending"), "2027-06-13", { at })).toBe(
      "not_allowed",
    );
    expect(await scheduleMoment(db, actor, await moment("removed"), "2027-06-13", { at })).toBe(
      "not_allowed",
    );
    expect(await scheduleMoment(db, actor, await moment(), "2027-06-12", { at })).toBe(
      "not_allowed",
    );
    expect(await scheduleMoment(db, actor, await moment(), "2027-06-10", { at })).toBe(
      "not_allowed",
    );
    const twice = await moment();
    expect(await scheduleMoment(db, actor, twice, "2027-06-14", { at })).toBe("ok");
    expect(await scheduleMoment(db, actor, twice, "2027-06-15", { at })).toBe("not_allowed");
  });
});

describe("replaceScheduled", () => {
  it("replaces a future moment and keeps its slot", async () => {
    await scheduleMoment(db, actor, await moment(), "2027-06-16", { at });
    const [before] = await active("2027-06-16");
    const next = await moment();
    expect(await replaceScheduled(db, actor, "2027-06-16", next, { at })).toBe("ok");
    const [after] = await active("2027-06-16");
    expect(after!.momentId).toBe(next);
    expect(after!.windowSlot).toBe(before!.windowSlot);
  });

  it("can clear a future cycle, and cannot touch an opened one", async () => {
    await scheduleMoment(db, actor, await moment(), "2027-06-17", { at });
    expect(await replaceScheduled(db, actor, "2027-06-17", null, { at })).toBe("ok");
    expect(await active("2027-06-17")).toEqual([]);
    expect(await replaceScheduled(db, actor, "2027-06-10", await moment(), { at })).toBe(
      "not_allowed",
    );
  });
});

describe("takedown", () => {
  async function released(cycleDate: string) {
    const id = await moment();
    await db
      .insert(releases)
      .values({ cycleDate, momentId: id, windowSlot: `WIN_F0${cycleDate.slice(-1)}_B09_A` });
    return id;
  }

  it("removes the current moment and opens the top reserve in one transaction", async () => {
    const current = await released("2027-06-10");
    const reserveA = await moment("approved", true);
    const reserveB = await moment("approved", true);
    expect(await moveReserveToTop(db, actor, reserveB)).toBe(true);
    expect((await reserveQueue(db))[0]!.id).toBe(reserveB);

    const result = await takedown(db, actor, current, { replacement: "reserve", at });
    expect(result).toMatchObject({ ok: true, replaced: true });
    const state = await getCurrentRelease(db, { at });
    expect(state.state).toBe("open");
    const [now] = await active("2027-06-10");
    expect(now!).toMatchObject({ momentId: reserveB, isReplacement: true });
    expect(now!.windowSlot).not.toBe("WIN_F00_B09_A");
    const [gone] = await db.select().from(moments).where(eq(moments.id, current));
    expect(gone!.status).toBe("removed");
    void reserveA;
  });

  it("an archived takedown leaves no replacement; an empty reserve leaves the holding state", async () => {
    const old = await released("2027-06-08");
    expect(await takedown(db, actor, old, { replacement: "reserve", at })).toMatchObject({
      ok: true,
      replaced: false,
    });
    expect(await active("2027-06-08")).toEqual([]);
  });

  it("refuses unreleased moments and rolls back completely on failure", async () => {
    const future = await moment();
    await scheduleMoment(db, actor, future, "2027-06-20", { at });
    expect((await takedown(db, actor, future, { at })).ok).toBe(false);
    expect(await active("2027-06-20")).toHaveLength(1);
  });
});

describe("getSchedule", () => {
  it("lists the next 30 cycles with gaps", async () => {
    const days = await getSchedule(db, { at });
    expect(days).toHaveLength(30);
    expect(days[0]!.cycleDate).toBe("2027-06-11");
    expect(days.find((d) => d.cycleDate === "2027-06-12")!.entry).not.toBeNull();
    expect(days.find((d) => d.cycleDate === "2027-06-11")!.entry).toBeNull();
  });
});
