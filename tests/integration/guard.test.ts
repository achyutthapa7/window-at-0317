import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, rateLimits, releases } from "@/server/db/schema";
import { GUARD_ACTOR, runGuard } from "@/server/release/guard";
import { prune } from "@/server/release/prune";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
const quiet = async () => "logged" as const;
const sent: string[][] = [];
const capture = async (m: string[]) => {
  sent.push(m);
  return "logged" as const;
};

beforeEach(async () => {
  if (db) await db.pool.end();
  db = await freshTestDatabase();
  sent.length = 0;
});
afterAll(async () => {
  await db.pool.end();
});

async function moment(opts: Partial<typeof moments.$inferInsert> = {}) {
  const [m] = await db
    .insert(moments)
    .values({ body: "b", originalBody: "b", source: "editorial", status: "approved", ...opts })
    .returning({ id: moments.id });
  return m!.id;
}
let slot = 0;
async function scheduleAt(cycleDate: string) {
  slot += 1;
  await db.insert(releases).values({
    cycleDate,
    momentId: await moment(),
    windowSlot: `WIN_F${String((slot % 11) + 1).padStart(2, "0")}_B0${(slot % 9) + 1}_A`,
  });
}
const activeOn = (d: string) =>
  db
    .select()
    .from(releases)
    .where(and(eq(releases.cycleDate, d), isNull(releases.withdrawnAt)));

// 2027-08-10 22:00 UTC: the next cycle (2027-08-11 03:17) is 5 h 17 min away.
const late = new Date("2027-08-10T22:00:00Z");
const early = new Date("2027-08-10T12:00:00Z");

describe("runGuard", () => {
  it("fills an empty next cycle from the reserve inside 6 h, once (idempotent)", async () => {
    await scheduleAt("2027-08-10");
    const reserve = await moment({ isReserve: true });
    const first = await runGuard(db, { at: late, alert: capture });
    expect(first.filled).toBe("2027-08-11");
    const second = await runGuard(db, { at: late, alert: quiet });
    expect(second.filled).toBeNull();
    const rows = await activeOn("2027-08-11");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.momentId).toBe(reserve);
    const audit = await db
      .select()
      .from(moderationEvents)
      .where(eq(moderationEvents.actorId, GUARD_ACTOR.id));
    expect(audit.map((a) => a.action)).toEqual(["schedule"]);
    expect(sent[0]!.join(" ")).toMatch(/filled from the reserve/);
  });

  it("does not fill early; it only warns about the week", async () => {
    await scheduleAt("2027-08-10");
    await moment({ isReserve: true });
    const report = await runGuard(db, { at: early, alert: capture });
    expect(report.filled).toBeNull();
    expect(await activeOn("2027-08-11")).toEqual([]);
    expect(report.emptyCycles).toHaveLength(7);
    expect(sent[0]!.join(" ")).toMatch(/Empty cycles in the next 7 days/);
  });

  it("empty schedule and empty reserve → holding state plus an alert, nothing invented", async () => {
    const report = await runGuard(db, { at: new Date("2027-08-10T03:30:00Z"), alert: capture });
    expect(report.current).toBe("holding");
    expect(sent[0]!.join(" ")).toMatch(/holding state/);
    expect(await db.select().from(releases)).toEqual([]);
  });

  it("a missed run causes no wrong state: a later run never publishes into an opened cycle", async () => {
    await moment({ isReserve: true });
    // The 03:17 release passed with nothing scheduled; the guard runs afterwards.
    const report = await runGuard(db, { at: new Date("2027-08-11T04:00:00Z"), alert: quiet });
    expect(await activeOn("2027-08-11")).toEqual([]);
    expect(report.current).toBe("holding");
    expect(report.filled).toBeNull(); // next cycle (08-12) is ~23 h away
  });
});

describe("prune (retention)", () => {
  it("clears old hashes, old rate-limit rows, withdrawn and old rejected submissions only", async () => {
    const at = new Date("2027-08-10T12:00:00Z");
    const old = new Date("2027-04-01T00:00:00Z"); // > 90 days before `at`
    const sub = { source: "submission" as const, consentVersion: "v", consentAt: old };
    const oldHash = await moment({
      ...sub,
      status: "pending",
      submitterHash: "h",
      submittedAt: old,
    });
    const newHash = await moment({
      ...sub,
      status: "pending",
      submitterHash: "h",
      submittedAt: at,
    });
    const withdrawn = await moment({ ...sub, status: "withdrawn" });
    const oldRejected = await moment({ ...sub, status: "rejected", updatedAt: old });
    const newRejected = await moment({ ...sub, status: "rejected", updatedAt: at });
    const published = await moment({ ...sub, status: "withdrawn" });
    await db
      .insert(releases)
      .values({ cycleDate: "2027-07-01", momentId: published, windowSlot: "WIN_F01_B01_A" });
    await db.insert(rateLimits).values([
      { key: "a", windowStart: old, count: 1 },
      { key: "b", windowStart: at, count: 1 },
    ]);

    const result = await prune(db, at);
    expect(result).toMatchObject({ rateLimitRows: 1, momentsDeleted: 2 });
    const ids = (
      await db.select({ id: moments.id, hash: moments.submitterHash }).from(moments)
    ).map((r) => r.id);
    expect(ids).not.toContain(withdrawn);
    expect(ids).not.toContain(oldRejected);
    expect(ids).toEqual(expect.arrayContaining([newRejected, published, oldHash, newHash]));
    const [o] = await db.select().from(moments).where(eq(moments.id, oldHash));
    const [n] = await db.select().from(moments).where(eq(moments.id, newHash));
    expect(o!.submitterHash).toBeNull();
    expect(n!.submitterHash).toBe("h");
    expect(await prune(db, at)).toMatchObject({
      rateLimitRows: 0,
      momentsDeleted: 0,
      hashesCleared: 0,
    });
  });
});
