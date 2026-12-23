import { describe, expect, it } from "vitest";
import {
  addCycleDays,
  cycleDateAt,
  isCycleDate,
  isReleased,
  nextReleaseAfter,
  releaseInstantFor,
} from "./cycle";

const at = (iso: string) => new Date(iso);

describe("cycleDateAt", () => {
  it("switches exactly at 03:17:00.000 UTC", () => {
    expect(cycleDateAt(at("2027-01-15T03:16:59.999Z"))).toBe("2027-01-14");
    expect(cycleDateAt(at("2027-01-15T03:17:00.000Z"))).toBe("2027-01-15");
  });

  it("handles month, year and leap-day boundaries", () => {
    expect(cycleDateAt(at("2027-03-01T02:00:00Z"))).toBe("2027-02-28");
    expect(cycleDateAt(at("2028-03-01T02:00:00Z"))).toBe("2028-02-29");
    expect(cycleDateAt(at("2028-01-01T03:16:59.999Z"))).toBe("2027-12-31");
    expect(cycleDateAt(at("2028-01-01T03:17:00Z"))).toBe("2028-01-01");
  });

  it("is the same instant everywhere: local time zones cannot matter", () => {
    // 09:01:59 Kathmandu (UTC+5:45) = 03:16:59Z; 19:17 previous day Los Angeles (UTC-8) = 03:17Z.
    expect(cycleDateAt(at("2027-01-15T09:01:59+05:45"))).toBe("2027-01-14");
    expect(cycleDateAt(at("2027-01-15T09:02:00+05:45"))).toBe("2027-01-15");
    expect(cycleDateAt(at("2027-01-14T19:17:00-08:00"))).toBe("2027-01-15");
    expect(cycleDateAt(at("2027-07-15T05:17:00+02:00"))).toBe("2027-07-15"); // Berlin summer time
  });

  it("rejects invalid instants", () => {
    expect(() => cycleDateAt(new Date("nope"))).toThrow(RangeError);
  });
});

describe("releaseInstantFor / nextReleaseAfter / isReleased", () => {
  it("returns 03:17:00.000Z on the cycle date", () => {
    expect(releaseInstantFor("2027-01-15").toISOString()).toBe("2027-01-15T03:17:00.000Z");
  });

  it("is the inverse of cycleDateAt at the boundary", () => {
    for (const d of ["2026-12-31", "2027-02-28", "2028-02-29", "2030-06-30"]) {
      expect(cycleDateAt(releaseInstantFor(d))).toBe(d);
    }
  });

  it("finds the next release strictly after an instant", () => {
    expect(nextReleaseAfter(at("2027-01-15T03:16:59.999Z")).toISOString()).toBe(
      "2027-01-15T03:17:00.000Z",
    );
    expect(nextReleaseAfter(at("2027-01-15T03:17:00.000Z")).toISOString()).toBe(
      "2027-01-16T03:17:00.000Z",
    );
    expect(nextReleaseAfter(at("2027-12-31T23:00:00Z")).toISOString()).toBe(
      "2028-01-01T03:17:00.000Z",
    );
  });

  it("isReleased is inclusive at the instant", () => {
    expect(isReleased("2027-01-15", at("2027-01-15T03:16:59.999Z"))).toBe(false);
    expect(isReleased("2027-01-15", at("2027-01-15T03:17:00.000Z"))).toBe(true);
  });
});

describe("isCycleDate / addCycleDays", () => {
  it("accepts only real calendar dates", () => {
    expect(isCycleDate("2028-02-29")).toBe(true);
    for (const bad of [
      "2027-02-29",
      "2027-13-01",
      "2027-1-5",
      "20270115",
      "2027-01-15T00:00",
      "",
    ]) {
      expect(isCycleDate(bad)).toBe(false);
    }
  });

  it("adds days across boundaries and rejects bad input", () => {
    expect(addCycleDays("2027-12-31", 1)).toBe("2028-01-01");
    expect(addCycleDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(() => addCycleDays("2027-02-30", 1)).toThrow(RangeError);
  });
});
