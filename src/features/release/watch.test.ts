import { describe, expect, it } from "vitest";
import {
  backoffMs,
  clockOffset,
  formatCountdown,
  formatLocalTime,
  msUntil,
  releaseJitterMs,
} from "./watch";

describe("clock offset", () => {
  it("uses the request midpoint, so a fast or slow client clock cancels out", () => {
    // Client clock 10 minutes behind; request took 200 ms.
    const server = Date.parse("2027-01-15T03:10:00.100Z");
    const start = server - 600_000 - 100;
    const end = start + 200;
    const offset = clockOffset(server, start, end);
    expect(offset).toBe(600_000);
    const target = Date.parse("2027-01-15T03:17:00Z");
    expect(msUntil(target, offset, end)).toBe(target - server - 100);
  });
});

describe("pacing", () => {
  it("jitters within 0–20 s and backs off to a 60 s ceiling", () => {
    expect(releaseJitterMs(() => 0)).toBe(0);
    expect(releaseJitterMs(() => 0.999999)).toBeLessThan(20_000);
    expect([0, 1, 2, 3, 4, 9].map(backoffMs)).toEqual([
      5_000, 10_000, 20_000, 40_000, 60_000, 60_000,
    ]);
  });
});

describe("formatting", () => {
  it("formats countdowns calmly", () => {
    expect(formatCountdown(0)).toBe("opening now");
    expect(formatCountdown(30_000)).toBe("in less than a minute");
    expect(formatCountdown(12 * 60_000)).toBe("in 12 min");
    expect(formatCountdown(5 * 3_600_000 + 12 * 60_000)).toBe("in 5 h 12 min");
    expect(formatCountdown(2 * 3_600_000)).toBe("in 2 h");
  });

  it("shows 03:17 UTC in local time zones, including 45-minute offsets", () => {
    const release = Date.parse("2027-01-15T03:17:00Z");
    expect(formatLocalTime(release, "Asia/Kathmandu")).toBe("09:02");
    expect(formatLocalTime(release, "America/Los_Angeles")).toBe("19:17");
    expect(formatLocalTime(release, "Europe/Berlin")).toBe("04:17");
  });
});
