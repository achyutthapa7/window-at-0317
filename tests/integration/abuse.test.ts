import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashReceiptCode, newReceiptCode, requesterHash } from "@/server/abuse/hashing";
import { consumeRateLimit } from "@/server/abuse/rateLimit";
import type { Database } from "@/server/db/client";
import { freshTestDatabase } from "../fixtures/db";

let db: Database;
beforeAll(async () => {
  db = await freshTestDatabase();
});
afterAll(async () => {
  await db.pool.end();
});

describe("consumeRateLimit", () => {
  it("allows up to the limit within a window, then blocks; a new window resets", async () => {
    const opts = { limit: 3, windowSeconds: 3600 };
    const at = new Date("2027-01-01T10:15:00Z");
    const results = [];
    for (let i = 0; i < 4; i++)
      results.push((await consumeRateLimit(db, "moment:abc", opts, at)).allowed);
    expect(results).toEqual([true, true, true, false]);
    expect((await consumeRateLimit(db, "moment:other", opts, at)).allowed).toBe(true);
    expect(
      (await consumeRateLimit(db, "moment:abc", opts, new Date("2027-01-01T11:00:00Z"))).allowed,
    ).toBe(true);
  });

  it("is atomic under concurrency", async () => {
    const opts = { limit: 5, windowSeconds: 3600 };
    const at = new Date("2027-02-01T10:00:00Z");
    const results = await Promise.all(
      Array.from({ length: 20 }, () => consumeRateLimit(db, "c", opts, at)),
    );
    expect(results.filter((r) => r.allowed)).toHaveLength(5);
  });
});

describe("hashing", () => {
  it("hashes IPs stably within a month and unlinkably across months, never containing the IP", () => {
    const jan = requesterHash("203.0.113.7", new Date("2027-01-03T00:00:00Z"));
    expect(requesterHash("203.0.113.7", new Date("2027-01-28T00:00:00Z"))).toBe(jan);
    expect(requesterHash("203.0.113.7", new Date("2027-02-01T00:00:00Z"))).not.toBe(jan);
    expect(requesterHash("203.0.113.8", new Date("2027-01-03T00:00:00Z"))).not.toBe(jan);
    expect(jan).not.toContain("203");
  });

  it("creates unambiguous receipt codes and stores only a hash", () => {
    const { code, display } = newReceiptCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{16}$/);
    expect(display.replaceAll("-", "")).toBe(code);
    expect(hashReceiptCode(code)).not.toContain(code);
    expect(newReceiptCode().code).not.toBe(code);
  });
});
