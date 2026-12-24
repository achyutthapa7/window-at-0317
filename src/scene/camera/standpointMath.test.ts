import { describe, expect, it } from "vitest";
import { clampLook, forward, LOOK, viewFor } from "./standpointMath";

describe("standpointMath", () => {
  it("clamps the look offset to ±70° yaw and ±35° pitch", () => {
    expect(clampLook({ yaw: 200, pitch: -90 })).toEqual({ yaw: LOOK.yaw, pitch: -LOOK.pitch });
    expect(clampLook({ yaw: -10, pitch: 5 })).toEqual({ yaw: -10, pitch: 5 });
  });

  it("yaw 0 looks out of the window (+Z), yaw 90 towards +X", () => {
    expect(forward(0, 0)[2]).toBeCloseTo(1);
    expect(forward(90, 0)[0]).toBeCloseTo(1);
    expect(Math.hypot(...forward(37, -20))).toBeCloseTo(1, 9);
  });

  it("the target is one metre ahead of the eye, inside the cone", () => {
    const v = viewFor([1, 0, -2], { yaw: 0, pitch: 0 }, { yaw: 500, pitch: 0 });
    expect(v.eye).toEqual([1, 0, -2]);
    const d = v.target.map((t, i) => t - v.eye[i]!);
    expect(Math.hypot(...d)).toBeCloseTo(1, 9);
    expect(d[0]).toBeCloseTo(Math.sin((70 * Math.PI) / 180), 6);
  });

  it("never flips over the pole", () => {
    const v = viewFor([0, 0, 0], { yaw: 0, pitch: -60 }, { yaw: 0, pitch: -35 });
    expect(v.target[1]! - v.eye[1]!).toBeGreaterThan(-1);
    expect(v.target[2]! - v.eye[2]!).toBeGreaterThan(0);
  });
});
