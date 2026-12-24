import { describe, expect, it } from "vitest";
import {
  applyInput,
  BUILDING_BOX,
  clampOrbit,
  damp,
  dampOrbit,
  direction,
  NEIGHBOUR_BOX,
  ORBIT,
  aimFor,
  orbitFrom,
  positionFor,
  radiusRange,
  rayBox,
  type Box,
  type Vec3,
} from "./orbitMath";

const inside = (p: Vec3, b: Box) => p.every((v, i) => v > b.min[i]! && v < b.max[i]!);

describe("orbitMath", () => {
  it("direction is a unit vector; yaw 0 faces +Z (facade A), yaw 90 faces +X", () => {
    for (const [y, p] of [
      [0, 0],
      [37, 20],
      [-120, 55],
    ] as const) {
      expect(Math.hypot(...direction(y, p))).toBeCloseTo(1, 9);
    }
    expect(direction(0, 0)[2]).toBeCloseTo(1);
    expect(direction(90, 0)[0]).toBeCloseTo(1);
  });

  it("rayBox finds entry and exit, and misses cleanly", () => {
    const box: Box = { min: [-1, -1, -1], max: [1, 1, 1] };
    expect(rayBox([0, 0, 0], [1, 0, 0], box)).toEqual([-1, 1]);
    expect(rayBox([-5, 0, 0], [1, 0, 0], box)).toEqual([4, 6]);
    expect(rayBox([-5, 3, 0], [1, 0, 0], box)).toBeNull();
    expect(rayBox([5, 0, 0], [1, 0, 0], box)).toBeNull(); // box is behind the ray
  });

  it("clamps pitch to 2–55° and radius to 14–90 m", () => {
    expect(clampOrbit({ yaw: 0, pitch: -30, radius: 50 }).pitch).toBe(ORBIT.pitchMin);
    expect(clampOrbit({ yaw: 0, pitch: 89, radius: 60 }).pitch).toBe(ORBIT.pitchMax);
    expect(clampOrbit({ yaw: 0, pitch: 10, radius: 500 }).radius).toBe(ORBIT.radiusMax);
    expect(clampOrbit({ yaw: 0, pitch: 10, radius: 1 }).radius).toBeGreaterThanOrEqual(14);
  });

  it("never puts the camera inside the building or the neighbour, at any yaw, pitch or zoom", () => {
    for (let yaw = -180; yaw <= 180; yaw += 5) {
      for (let pitch = -10; pitch <= 70; pitch += 6) {
        for (const radius of [0, 14, 25, 40, 60, 90, 200]) {
          const o = clampOrbit({ yaw, pitch, radius });
          const p = positionFor(o);
          expect(inside(p, BUILDING_BOX), `building at ${yaw}/${pitch}/${radius}`).toBe(false);
          expect(inside(p, NEIGHBOUR_BOX), `neighbour at ${yaw}/${pitch}/${radius}`).toBe(false);
          expect(p[1]).toBeGreaterThanOrEqual(ORBIT.minHeight);
          expect(o.pitch).toBeGreaterThanOrEqual(ORBIT.pitchMin);
          expect(o.pitch).toBeLessThanOrEqual(ORBIT.pitchMax);
          expect(o.radius).toBeLessThanOrEqual(ORBIT.radiusMax);
        }
      }
    }
  });

  it("the neighbour never hides the building centre, at any yaw and zoom", () => {
    for (let yaw = 0; yaw < 360; yaw += 3) {
      for (const radius of [14, 30, 60, 90]) {
        const o = clampOrbit({ yaw, pitch: ORBIT.pitchMin, radius });
        const hit = rayBox(ORBIT.target, direction(o.yaw, o.pitch), NEIGHBOUR_BOX);
        expect(hit === null || hit[0] >= o.radius, `yaw ${yaw} r ${radius}`).toBe(true);
      }
    }
  });

  it("climbs over the neighbour instead of pinning the camera against the facade", () => {
    for (let yaw = 100; yaw <= 170; yaw += 5) {
      const o = clampOrbit({ yaw, pitch: ORBIT.pitchMin, radius: 70 });
      // Either far enough away, or as high as allowed.
      expect(o.radius >= ORBIT.comfortRadius - 1e-6 || o.pitch === ORBIT.pitchMax).toBe(true);
    }
    // Zoomed in close by choice: no forced climb.
    const near = clampOrbit({ yaw: 0, pitch: 5, radius: 20 });
    expect(near.pitch).toBe(5);
  });

  it("the goal keeps the user's pitch; only the shown orbit climbs", () => {
    const goal = applyInput({ yaw: 135, pitch: 5, radius: 70 }, {});
    expect(goal.pitch).toBe(5);
    expect(clampOrbit(goal).pitch).toBeGreaterThan(5);
    expect(clampOrbit({ ...goal, yaw: 0 }).pitch).toBe(5);
  });

  it("raises pitch where no radius fits at a low pitch", () => {
    // Search for a blocked low-pitch direction; if one exists, clamping must lift it.
    for (let yaw = 90; yaw <= 180; yaw += 1) {
      const r = radiusRange(yaw, ORBIT.pitchMin);
      if (r.max < r.min) {
        const o = clampOrbit({ yaw, pitch: ORBIT.pitchMin, radius: 40 });
        expect(o.pitch).toBeGreaterThan(ORBIT.pitchMin);
        const ok = radiusRange(yaw, o.pitch);
        expect(ok.max).toBeGreaterThanOrEqual(ok.min);
      }
    }
  });

  it("the minimum radius grows at steep pitch so the camera clears the roof", () => {
    expect(radiusRange(0, 55).min).toBeGreaterThan(radiusRange(0, 2).min);
  });

  it("orbitFrom inverts positionFor for a valid orbit", () => {
    const o = clampOrbit({ yaw: 30, pitch: 20, radius: 60 });
    const back = orbitFrom(positionFor(o));
    expect(back.yaw).toBeCloseTo(o.yaw, 6);
    expect(back.pitch).toBeCloseTo(o.pitch, 6);
    expect(back.radius).toBeCloseTo(o.radius, 6);
  });

  it("orbitFrom clamps the establishing camera (below the target) into the bounds", () => {
    const o = orbitFrom([44, 1.6, 58]);
    expect(o.pitch).toBe(ORBIT.pitchMin);
    expect(o.yaw).toBeGreaterThan(0);
    expect(o.yaw).toBeLessThan(45);
  });

  it("damping is frame-rate independent and converges", () => {
    const one = damp(0, 10, 8, 1 / 30);
    const two = damp(damp(0, 10, 8, 1 / 60), 10, 8, 1 / 60);
    expect(two).toBeCloseTo(one, 9);
    const o = dampOrbit({ yaw: 0, pitch: 10, radius: 40 }, { yaw: 90, pitch: 30, radius: 60 }, 5);
    expect(o.yaw).toBeCloseTo(90, 6);
    expect(o.radius).toBeCloseTo(60, 6);
  });

  it("applyInput turns drags and zoom into a clamped goal; yaw wraps freely (full 360°)", () => {
    const g = { yaw: 350, pitch: 10, radius: 50 };
    expect(applyInput(g, { dYaw: 20 }).yaw).toBe(370);
    expect(applyInput(g, { dPitch: 100 }).pitch).toBe(ORBIT.pitchMax);
    expect(applyInput(g, { zoom: 0.01 }).radius).toBeGreaterThanOrEqual(ORBIT.radiusMin);
    expect(applyInput(g, {}).radius).toBe(50);
  });
});

describe("aimFor", () => {
  it("faces each facade's window from in front of it, outside the building", () => {
    const windows = [
      { center: [10, 20, 0.2], normal: [0, 0, 1] }, // facade A
      { center: [12, 21, -13.8], normal: [0, 0, -1] }, // facade C (rear)
      { center: [32.6, 8, -5], normal: [1, 0, 0] }, // facade B
    ] as const;
    for (const w of windows) {
      const p = positionFor(aimFor(w));
      const out = (p[0] - w.center[0]) * w.normal[0] + (p[2] - w.center[2]) * w.normal[2];
      expect(out).toBeGreaterThan(5);
      expect(inside(p, BUILDING_BOX)).toBe(false);
    }
  });
});
