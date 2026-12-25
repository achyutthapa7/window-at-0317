import { describe, expect, it } from "vitest";
import {
  clampLook,
  clampZoom,
  forward,
  LOOK,
  ROOM_FOV,
  roomFov,
  roomLift,
  viewFor,
  ZOOM,
} from "./standpointMath";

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

describe("room framing on phones (CP47)", () => {
  const across = (fov: number, aspect: number) =>
    (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * aspect) * 180) / Math.PI;

  it("keeps 55° in landscape and widens portrait to at least 56° across, at most 84°", () => {
    expect(roomFov(16 / 9)).toBe(ROOM_FOV.landscape);
    expect(roomFov(1)).toBe(ROOM_FOV.landscape);
    for (const aspect of [0.75, 0.6, 0.46]) {
      const fov = roomFov(aspect);
      expect(fov).toBeGreaterThanOrEqual(ROOM_FOV.landscape);
      expect(fov).toBeLessThanOrEqual(ROOM_FOV.max);
      if (fov < ROOM_FOV.max) expect(across(fov, aspect)).toBeCloseTo(ROOM_FOV.minAcross, 3);
    }
    expect(roomFov(0.3)).toBe(ROOM_FOV.max);
  });

  it("lifts the room above the text in portrait only", () => {
    expect(roomLift(16 / 9)).toBe(0);
    expect(roomLift(390 / 844)).toBeGreaterThan(0);
  });
});

describe("room zoom (CP51)", () => {
  it("keeps the zoom between the closest view and the standpoint's own", () => {
    expect(clampZoom(0.1)).toBe(ZOOM.closest);
    expect(clampZoom(3)).toBe(ZOOM.widest);
    expect(clampZoom(0.8)).toBe(0.8);
  });
});
