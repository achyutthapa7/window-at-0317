import { describe, expect, it } from "vitest";
import { INSPECT, inspectEye, inspectFov, mix } from "./inspectPose";

const dist = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

describe("inspect pose (CP51)", () => {
  it("leans half the way toward a thing across the room", () => {
    const eye = inspectEye([0, 1.6, 0], [0, 0.8, -2]);
    expect(dist(eye, [0, 0.8, -2])).toBeCloseTo(dist([0, 1.6, 0], [0, 0.8, -2]) / 2, 5);
  });
  it("stays at least the nearest distance away", () => {
    const eye = inspectEye([0, 0, 0], [0, 0, -1]);
    expect(dist(eye, [0, 0, -1])).toBeCloseTo(INSPECT.nearest, 5);
  });
  it("does not move when the thing is already close", () => {
    expect(inspectEye([1, 1, 1], [1, 1, 1.5])).toEqual([1, 1, 1]);
  });
  it("never stops further than the furthest distance", () => {
    const eye = inspectEye([0, 0, 0], [0, 0, -6]);
    expect(dist(eye, [0, 0, -6])).toBeCloseTo(INSPECT.furthest, 5);
  });
  it("narrows the view with the blend and clamps it", () => {
    expect(inspectFov(60, 0)).toBe(60);
    expect(inspectFov(60, 1)).toBeCloseTo(60 * INSPECT.narrow, 5);
    expect(inspectFov(60, 2)).toBeCloseTo(60 * INSPECT.narrow, 5);
    expect(inspectFov(60, -1)).toBe(60);
  });
  it("mixes two points", () => {
    expect(mix([0, 0, 0], [2, 4, 6], 0.5)).toEqual([1, 2, 3]);
  });
});
