import { Matrix4 } from "three";
import { describe, expect, it } from "vitest";
import { ROOM_STAGES, stageOf } from "@content/world/stage";
import type { Pose } from "@/scene/camera/pose";
import {
  casementOpen,
  doorIndex,
  entryIndex,
  entryPose,
  isWindowVisit,
  OUTSIDE,
  throughPath,
} from "./flyThrough";

const I = new Matrix4().toArray();
const outside: Pose = { position: [0, -0.25, 2.6], target: [0, 0, 0], fov: 42, shift: 0 };
const far: Pose = { position: [0, 10, 30], target: [0, 5, 0], fov: 44, shift: 0 };
const lerp = (t: number): Pose => ({
  position: far.position.map((v, i) => v + (outside.position[i]! - v) * t) as Pose["position"],
  target: outside.target,
  fov: 44 + (42 - 44) * t,
  shift: 0,
});

describe("fly-through entry (CP50)", () => {
  it("enters apartments by the window and spaces by their door", () => {
    expect(isWindowVisit("602")).toBe(true);
    expect(isWindowVisit("stairwell")).toBe(false);
    expect(ROOM_STAGES["602"].standpoints[entryIndex("602")]!.id).toBe("inside");
    expect(ROOM_STAGES["404"].standpoints[doorIndex("404")]!.id).toBe("doorway");
    expect(entryIndex("rooftop")).toBe(0);
  });

  it("every apartment's entry looks into the room from inside the glass", () => {
    for (const [id, stage] of Object.entries(ROOM_STAGES)) {
      if (!stage.anchor.startsWith("WIN_")) continue;
      const s = stage.standpoints.find((x) => x.id === "inside");
      expect(s, id).toBeDefined();
      expect(s!.position[2]).toBeLessThan(-0.3); // behind the glass (+Z is outside)
      expect(Math.abs(Math.abs(s!.yaw) - 180)).toBeLessThan(30); // facing in
    }
  });

  it("opens the casements before the glass, never after", () => {
    expect(casementOpen(0)).toBe(0);
    expect(casementOpen(0.3)).toBe(0);
    expect(casementOpen(OUTSIDE)).toBe(1);
    expect(casementOpen(1)).toBe(1);
  });

  it("joins the approach to the entry pose without a jump", () => {
    const entry = entryPose("602", I, 62);
    const path = throughPath(outside, lerp, entry, I);
    expect(path(0).position).toEqual(far.position);
    const before = path(OUTSIDE - 1e-6).position;
    const after = path(OUTSIDE).position;
    expect(Math.hypot(...before.map((v, i) => v - after[i]!))).toBeLessThan(0.01);
    const end = path(1).position;
    expect(Math.hypot(...end.map((v, i) => v - entry.position[i]!))).toBeLessThan(1e-6);
    expect(path(1).fov).toBeCloseTo(62);
    // It passes the window plane near the opening's centre (inside the 1.5 m × 1.6 m hole).
    let crossing: number[] | null = null;
    for (let t = OUTSIDE; t <= 1; t += 0.001) {
      const p = path(t).position;
      if (p[2] <= 0) {
        crossing = p;
        break;
      }
    }
    expect(crossing).not.toBeNull();
    expect(Math.abs(crossing![0]!)).toBeLessThan(0.3);
    expect(Math.abs(crossing![1]! + 0.12)).toBeLessThan(0.3);
  });
});

describe("the moment room (CP63, D91)", () => {
  it("is entered through its window, at its inside standpoint", () => {
    expect(isWindowVisit("moment")).toBe(true);
    expect(stageOf("moment").standpoints[entryIndex("moment")]?.id).toBe("inside");
    // it has no fixed anchor: the scene places it at the current slot
    expect(stageOf("moment").anchor).toBe("");
    expect(Object.keys(ROOM_STAGES)).not.toContain("moment");
  });
});
