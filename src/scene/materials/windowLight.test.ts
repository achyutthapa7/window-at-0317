import { describe, expect, it } from "vitest";
import { approach, breathe, TARGETS, targetFor } from "./windowLight";

describe("hero window light", () => {
  it("orders the states by brightness and opens only in 'open' (25–40°)", () => {
    const order = ["dormant", "expectant", "current", "open"] as const;
    for (let i = 1; i < order.length; i += 1) {
      expect(TARGETS[order[i]!].room).toBeGreaterThan(TARGETS[order[i - 1]!].room);
    }
    expect(TARGETS.current.leaf).toBe(0);
    expect(TARGETS.open.leaf).toBeGreaterThanOrEqual(25);
    expect(TARGETS.open.leaf).toBeLessThanOrEqual(40);
    expect(TARGETS.open.room / TARGETS.current.room).toBeCloseTo(1.2); // "+20%"
  });

  it("eases the same amount whatever the frame rate", () => {
    let a = TARGETS.dormant;
    for (let i = 0; i < 60; i += 1) a = approach(a, TARGETS.current, 1 / 60, 0.5);
    let b = TARGETS.dormant;
    for (let i = 0; i < 30; i += 1) b = approach(b, TARGETS.current, 1 / 30, 0.5);
    expect(a.room).toBeCloseTo(b.room, 10);
    // 1 s at tau 0.5 s covers 1 - e^-2 of the way from 0.04 to 1.
    expect(a.room).toBeCloseTo(0.04 + 0.96 * (1 - Math.exp(-2)), 5);
  });

  it("jumps immediately with reduced motion and does not breathe", () => {
    expect(approach(TARGETS.dormant, TARGETS.open, 0.016, 0)).toEqual(TARGETS.open);
    expect(targetFor("expectant", 4.5, true)).toEqual(TARGETS.expectant);
    expect(breathe(0)).toBeCloseTo(0.5);
    expect(targetFor("expectant", 4.5, false).room).toBeCloseTo(
      TARGETS.expectant.room * breathe(4.5),
    );
  });
});
