import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/client";
import { moderationEvents, moments, releases, responses } from "@/server/db/schema";
import { seed } from "@/server/db/seed";
import { freshTestDatabase, pgErrorCode } from "../fixtures/db";

let db: Database;

beforeAll(async () => {
  db = await freshTestDatabase();
});
afterAll(async () => {
  await db.pool.end();
});

let counter = 0;
async function approvedMoment(): Promise<string> {
  counter += 1;
  const [row] = await db
    .insert(moments)
    .values({
      body: `Test moment ${counter}`,
      originalBody: `Test moment ${counter}`,
      source: "editorial",
      status: "approved",
    })
    .returning({ id: moments.id });
  return row!.id;
}

function slot(n: number): string {
  return `WIN_F${String((n % 11) + 1).padStart(2, "0")}_B${String((n % 9) + 1).padStart(2, "0")}_${"ABCD"[Math.floor(n / 99) % 4]}`;
}

describe("releases", () => {
  it("computes release_at as 03:17:00 UTC on the cycle date (09:02 in Kathmandu)", async () => {
    const [row] = await db
      .insert(releases)
      .values({ cycleDate: "2028-02-29", momentId: await approvedMoment(), windowSlot: slot(1) })
      .returning();
    expect(row!.releaseAt.toISOString()).toBe("2028-02-29T03:17:00.000Z");
    const { rows } = await db.pool.query<{ ktm: string }>(
      "select to_char(release_at at time zone 'Asia/Kathmandu', 'HH24:MI') as ktm from releases where id = $1",
      [row!.id],
    );
    expect(rows[0]!.ktm).toBe("09:02");
  });

  it("rejects writing release_at directly", async () => {
    const code = await pgErrorCode(
      db.execute(sql`insert into releases (cycle_date, release_at, moment_id, window_slot)
        values ('2030-01-01', now(), ${await approvedMoment()}, ${slot(2)})`),
    );
    expect(code).toBe("428C9"); // generated column cannot be written
  });

  it("allows one active release per cycle, and a replacement after withdrawal", async () => {
    const first = await db
      .insert(releases)
      .values({ cycleDate: "2030-02-01", momentId: await approvedMoment(), windowSlot: slot(3) })
      .returning();
    expect(
      await pgErrorCode(
        db.insert(releases).values({
          cycleDate: "2030-02-01",
          momentId: await approvedMoment(),
          windowSlot: slot(4),
        }),
      ),
    ).toBe("23505");

    await db.update(releases).set({ withdrawnAt: new Date() }).where(eq(releases.id, first[0]!.id));
    const replacement = await db
      .insert(releases)
      .values({
        cycleDate: "2030-02-01",
        momentId: await approvedMoment(),
        windowSlot: slot(4),
        isReplacement: true,
      })
      .returning();
    expect(replacement).toHaveLength(1);
  });

  it("rejects a moment or a window slot used by two active releases", async () => {
    const momentId = await approvedMoment();
    await db.insert(releases).values({ cycleDate: "2030-03-01", momentId, windowSlot: slot(5) });
    expect(
      await pgErrorCode(
        db.insert(releases).values({ cycleDate: "2030-03-02", momentId, windowSlot: slot(6) }),
      ),
    ).toBe("23505");
    expect(
      await pgErrorCode(
        db.insert(releases).values({
          cycleDate: "2030-03-03",
          momentId: await approvedMoment(),
          windowSlot: slot(5),
        }),
      ),
    ).toBe("23505");
  });

  it("rejects malformed window slot ids", async () => {
    expect(
      await pgErrorCode(
        db.insert(releases).values({
          cycleDate: "2030-04-01",
          momentId: await approvedMoment(),
          windowSlot: "WIN_7_3",
        }),
      ),
    ).toBe("23514");
  });

  it("prevents deleting a moment that has a release", async () => {
    const momentId = await approvedMoment();
    await db.insert(releases).values({ cycleDate: "2030-05-01", momentId, windowSlot: slot(7) });
    expect(await pgErrorCode(db.delete(moments).where(eq(moments.id, momentId)))).toBe("23503");
  });
});

describe("moments", () => {
  it("requires recorded consent for visitor submissions only", async () => {
    const base = { body: "x", originalBody: "x" } as const;
    expect(await pgErrorCode(db.insert(moments).values({ ...base, source: "submission" }))).toBe(
      "23514",
    );
    await expect(
      db
        .insert(moments)
        .values({ ...base, source: "submission", consentVersion: "v1", consentAt: new Date() }),
    ).resolves.toBeDefined();
    await expect(db.insert(moments).values({ ...base, source: "fiction" })).resolves.toBeDefined();
  });

  it("only approved moments can be in the reserve", async () => {
    const base = { body: "x", originalBody: "x", source: "editorial", isReserve: true } as const;
    expect(await pgErrorCode(db.insert(moments).values({ ...base, status: "pending" }))).toBe(
      "23514",
    );
    await expect(db.insert(moments).values({ ...base, status: "approved" })).resolves.toBeDefined();
  });

  it("rejects empty bodies", async () => {
    expect(
      await pgErrorCode(
        db.insert(moments).values({ body: "", originalBody: "", source: "editorial" }),
      ),
    ).toBe("23514");
  });
});

describe("responses", () => {
  it("requires approved_at exactly when approved", async () => {
    const momentId = await approvedMoment();
    expect(
      await pgErrorCode(
        db.insert(responses).values({ momentId, body: "Thank you.", status: "approved" }),
      ),
    ).toBe("23514");
    await expect(
      db
        .insert(responses)
        .values({ momentId, body: "Thank you.", status: "approved", approvedAt: new Date() }),
    ).resolves.toBeDefined();
    expect(
      await pgErrorCode(
        db
          .insert(responses)
          .values({ momentId, body: "Hi", status: "pending", approvedAt: new Date() }),
      ),
    ).toBe("23514");
  });
});

describe("moderation_events (audit trail)", () => {
  it("accepts inserts but blocks update, delete and truncate", async () => {
    const [event] = await db
      .insert(moderationEvents)
      .values({
        actorId: "test",
        targetType: "moment",
        targetId: await approvedMoment(),
        action: "approve",
      })
      .returning();
    expect(
      await pgErrorCode(
        db.update(moderationEvents).set({ note: "x" }).where(eq(moderationEvents.id, event!.id)),
      ),
    ).toBe("42501");
    expect(
      await pgErrorCode(db.delete(moderationEvents).where(eq(moderationEvents.id, event!.id))),
    ).toBe("42501");
    expect(await pgErrorCode(db.execute(sql`truncate moderation_events`))).toBe("42501");
  });
});

describe("seed", () => {
  it("seeds only clearly labeled editorial fixtures", async () => {
    const fresh = await freshTestDatabase();
    try {
      await seed(fresh);
      const rows = await fresh.select().from(moments);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.source).toBe("editorial");
        expect(row.title).toMatch(/^Fixture:/);
      }
    } finally {
      await fresh.pool.end();
    }
  });
});
