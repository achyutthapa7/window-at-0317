import { describe, expect, it } from "vitest";
import { approachPath, coverView, currentShot, drift, parallaxDeg, windowShot } from "./pose";
import { SHOTS } from "./shots";

const slot = {
  center: [12.6, 21.15, -0.28] as [number, number, number],
  normal: [0, 0, 1] as [number, number, number],
};

describe("camera poses", () => {
  it("frames the window 2.6 m out and 0.25 m below, without lens shift", () => {
    const w = windowShot(slot, 16 / 9);
    expect(w.position[2]).toBeCloseTo(-0.28 + 2.6);
    expect(w.position[1]).toBeCloseTo(21.15 - 0.25);
    expect(w.shift).toBe(0);
    expect(windowShot(slot, 0.46).fov).toBe(60);
  });

  it("puts the current shot at about 70% of the establishing distance", () => {
    const c = currentShot(slot, 16 / 9);
    const e = SHOTS.establishingDesktop.position;
    const d = (p: readonly number[]) => Math.hypot(p[0]! - slot.center[0], p[2]! - slot.center[2]);
    expect(d(c.position) / d(e)).toBeGreaterThan(0.65);
    expect(d(c.position) / d(e)).toBeLessThan(0.75);
    expect(c.position[1]).toBe(e[1]); // horizontal camera, shift does the framing
  });

  it("approaches without overshoot and ends exactly at the window shot", () => {
    const from = currentShot(slot, 16 / 9);
    const to = windowShot(slot, 16 / 9);
    const path = approachPath(from, to);
    expect(path(0).position).toEqual(from.position);
    for (let i = 0; i < 3; i += 1) expect(path(1).position[i]).toBeCloseTo(to.position[i]!, 6);
    let prevDist = Infinity;
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const p = path(t).position;
      const dist = Math.hypot(p[0] - to.position[0], p[2] - to.position[2]);
      expect(dist).toBeLessThanOrEqual(prevDist + 1e-6); // monotone in plan: no overshoot
      expect(p[1]).toBeLessThanOrEqual(to.position[1] + 1e-6); // never climbs above sill height
      prevDist = dist;
    }
  });

  it("keeps drift and parallax within spec, and off when still / disabled", () => {
    for (let s = 0; s < 20; s += 0.5) {
      const d = drift(s, false);
      expect(Math.abs(d.yawDeg)).toBeLessThanOrEqual(0.3);
      for (const o of d.offset) expect(Math.abs(o)).toBeLessThanOrEqual(0.05);
    }
    expect(drift(3, true)).toEqual({ offset: [0, 0, 0], yawDeg: 0 });
    expect(parallaxDeg({ x: 5, y: -5 }, true)).toEqual({ yaw: -0.6, pitch: -0.6 });
    expect(parallaxDeg({ x: 1, y: 1 }, false)).toEqual({ yaw: 0, pitch: 0 });
  });
});

describe("cover-crop camera (poster alignment)", () => {
  it("keeps the shot when the viewport is the frame aspect or narrower", () => {
    expect(coverView(44, 0.3, 16 / 9, 16 / 9)).toEqual({ fov: 44, shift: 0.3 });
    expect(coverView(44, 0.3, 1.5, 16 / 9)).toEqual({ fov: 44, shift: 0.3 });
  });

  it("crops top and bottom on wider viewports, like object-fit: cover", () => {
    const frame = 16 / 9;
    const wide = 21 / 9;
    const v = coverView(44, 0.3, wide, frame);
    const t = (deg: number) => Math.tan(((deg / 2) * Math.PI) / 180);
    // Same horizontal extent as the poster frame...
    expect(t(v.fov) * wide).toBeCloseTo(t(44) * frame, 10);
    // ...and the same world point at the frame's centre line: shift × visible = f × frame.
    expect(v.shift * t(v.fov)).toBeCloseTo(0.3 * t(44), 10);
  });
});
