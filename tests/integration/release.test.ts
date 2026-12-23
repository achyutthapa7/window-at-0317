import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moments, releases } from "@/server/db/schema";
import { getArchive, getCurrentRelease, getMomentByCycleDate } from "@/server/release/service";
import { addCycleDays, releaseInstantFor } from "@/shared/time/cycle";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
let n = 0;

async function schedule(cycleDate: string, body = `Moment for ${cycleDate}`) {
  n += 1;
  const [m] = await db
    .insert(moments)
    .values({
      body,
      originalBody: body,
      source: "submission",
      status: "approved",
      consentVersion: "v1",
      consentAt: new Date(),
      submitterHash: "hash-secret",
      contributorNote: "note-secret",
    })
    .returning({ id: moments.id });
  const [r] = await db
    .insert(releases)
    .values({
      cycleDate,
      momentId: m!.id,
      windowSlot: `WIN_F${String((n % 11) + 1).padStart(2, "0")}_B${String((Math.floor(n / 11) % 9) + 1).padStart(2, "0")}_A`,
    })
    .returning();
  return { momentId: m!.id, releaseId: r!.id };
}

beforeAll(async () => {
  db = await freshTestDatabase();
  await schedule("2027-01-13");
  await schedule("2027-01-14");
  await schedule("2027-01-15", "Tomorrow's secret text");
});
afterAll(async () => {
  await db.pool.end();
});

describe("database and cycle.ts agree on the 03:17 UTC rule", () => {
  it("release_at equals releaseInstantFor(cycle_date) for every row", async () => {
    for (const d of ["2026-12-31", "2027-02-28", "2028-02-29", "2030-06-30"]) await schedule(d);
    const rows = await db.select({ d: releases.cycleDate, at: releases.releaseAt }).from(releases);
    for (const row of rows)
      expect(row.at.toISOString()).toBe(releaseInstantFor(row.d).toISOString());
  });
});

describe("getCurrentRelease", () => {
  it("one millisecond before 03:17 the previous moment is current and tomorrow's is not exposed", async () => {
    const state = await getCurrentRelease(db, { at: new Date("2027-01-15T03:16:59.999Z") });
    expect(state.state).toBe("open");
    expect(state.cycleDate).toBe("2027-01-14");
    expect(JSON.stringify(state)).not.toContain("Tomorrow's secret text");
    expect(state.nextReleaseAt).toBe("2027-01-15T03:17:00.000Z");
  });

  it("at exactly 03:17:00.000 UTC the new moment becomes current", async () => {
    const state = await getCurrentRelease(db, { at: new Date("2027-01-15T03:17:00.000Z") });
    expect(state.cycleDate).toBe("2027-01-15");
    expect(state.moment?.body).toBe("Tomorrow's secret text");
  });

  it("is identical for the same instant regardless of how it was expressed (time zones)", async () => {
    const a = await getCurrentRelease(db, { at: new Date("2027-01-14T12:00:00Z") });
    const b = await getCurrentRelease(db, { at: new Date("2027-01-14T17:45:00+05:45") });
    const c = await getCurrentRelease(db, { at: new Date("2027-01-14T04:00:00-08:00") });
    expect(b).toEqual(a);
    expect(c).toEqual(a);
  });

  it("returns an explicit holding state when the cycle has nothing published", async () => {
    const state = await getCurrentRelease(db, { at: new Date("2027-01-20T12:00:00Z") });
    expect(state).toMatchObject({ state: "holding", cycleDate: "2027-01-20", moment: null });
  });

  it("never exposes internal fields", async () => {
    const state = await getCurrentRelease(db, { at: new Date("2027-01-14T12:00:00Z") });
    expect(JSON.stringify(state)).not.toMatch(/secret|hash|note/i);
  });

  it("uses the database clock when no instant is given", async () => {
    const state = await getCurrentRelease(db);
    expect(Math.abs(Date.parse(state.serverNow) - Date.now())).toBeLessThan(60_000);
  });
});

describe("withdrawal and removal", () => {
  it("a withdrawn current release falls to holding; a replacement takes over", async () => {
    const { releaseId } = await schedule("2027-02-01");
    const at = new Date("2027-02-01T10:00:00Z");
    expect((await getCurrentRelease(db, { at })).state).toBe("open");
    await db.update(releases).set({ withdrawnAt: at }).where(eq(releases.id, releaseId));
    expect((await getCurrentRelease(db, { at })).state).toBe("holding");
    await schedule("2027-02-01", "Replacement");
    expect((await getCurrentRelease(db, { at })).moment?.body).toBe("Replacement");
  });

  it("a removed moment disappears from current, lookup and archive", async () => {
    const { momentId } = await schedule("2027-03-01", "To be removed");
    await db.update(moments).set({ status: "removed" }).where(eq(moments.id, momentId));
    const at = new Date("2027-03-05T00:00:00Z");
    expect(await getMomentByCycleDate(db, "2027-03-01", { at })).toBeNull();
    expect((await getArchive(db, { at })).map((e) => e.cycleDate)).not.toContain("2027-03-01");
  });
});

describe("getMomentByCycleDate", () => {
  const at = new Date("2027-01-14T12:00:00Z");

  it("returns past and current moments, flagged correctly", async () => {
    expect((await getMomentByCycleDate(db, "2027-01-13", { at }))?.isCurrent).toBe(false);
    expect((await getMomentByCycleDate(db, "2027-01-14", { at }))?.isCurrent).toBe(true);
  });

  it("returns null for future, unknown and malformed dates alike", async () => {
    expect(await getMomentByCycleDate(db, "2027-01-15", { at })).toBeNull();
    expect(await getMomentByCycleDate(db, "2027-01-10", { at })).toBeNull();
    expect(await getMomentByCycleDate(db, "2027-02-30", { at })).toBeNull();
    expect(await getMomentByCycleDate(db, "'; drop table releases; --", { at })).toBeNull();
  });
});

describe("getArchive", () => {
  it("lists only released cycles before the current one, newest first", async () => {
    const at = new Date("2027-01-15T03:17:00Z");
    const archive = await getArchive(db, { at });
    const dates = archive.map((e) => e.cycleDate);
    expect(dates).toContain("2027-01-14");
    expect(dates).not.toContain("2027-01-15");
    expect(dates.every((d) => d < "2027-01-15")).toBe(true);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(addCycleDays(dates[0]!, 1)).toBe("2027-01-15");
  });
});
