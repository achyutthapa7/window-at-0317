import { describe, expect, it } from "vitest";
import { Group, Mesh, Object3D, Vector3 } from "three";
import { ROOM_STAGES } from "@content/world/stage";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import { LIFE_COUNTS, lifeCode, pickLife } from "./pick";
import { cycleOf, isOn, litAt, MIN_PERIOD } from "./schedule";
import { prepareSpinners, readSpin, spinAngle, stepSpinners } from "./spinners";

describe("the exterior's loops (CP45, 07 §7)", () => {
  const life = pickLife(BUILDING_SLOTS);
  const byId = new Map(BUILDING_SLOTS.map((s) => [s.id, s]));
  const rooms = new Set<string>(Object.values(ROOM_STAGES).map((s) => s.anchor));

  it("picks 4 swaying curtains, 2 silhouettes and 5 switching lights, deterministically", () => {
    expect(life.sway).toHaveLength(LIFE_COUNTS.sway);
    expect(life.silhouette).toHaveLength(LIFE_COUNTS.silhouette);
    expect(life.switching).toHaveLength(LIFE_COUNTS.switching);
    expect(pickLife([...BUILDING_SLOTS].reverse())).toEqual(life);
    const all = [...life.sway, ...life.silhouette, ...life.switching];
    expect(new Set(all).size).toBe(all.length);
  });

  it("curtains and silhouettes are lit windows; switching lights are dark never-story ones", () => {
    for (const id of [...life.sway, ...life.silhouette]) expect(byId.get(id)?.lit).toBe(true);
    for (const id of life.switching) {
      expect(byId.get(id)?.lit).toBe(false);
      expect(byId.get(id)?.storyEligible).toBe(false);
    }
  });

  it("spreads out: no two picks are windows of the same flat (floor and bay)", () => {
    const flats = [...life.sway, ...life.silhouette, ...life.switching].map((id) => {
      const s = byId.get(id)!;
      return `${s.floor}:${s.bay}`;
    });
    expect(new Set(flats).size).toBe(flats.length);
  });

  it("never touches an explorable room's flat (any of its windows)", () => {
    const roomFlats = new Set(
      BUILDING_SLOTS.filter((s) => rooms.has(s.id)).map((s) => `${s.floor}:${s.bay}`),
    );
    for (const id of [...life.sway, ...life.silhouette, ...life.switching]) {
      const s = byId.get(id)!;
      expect(rooms.has(id)).toBe(false);
      expect(roomFlats.has(`${s.floor}:${s.bay}`)).toBe(false);
    }
  });

  it("codes the shader's loops per window", () => {
    expect(lifeCode(life.sway[0]!, life)).toBe(1);
    expect(lifeCode(life.silhouette[0]!, life)).toBe(2);
    expect(lifeCode(life.switching[0]!, life)).toBe(0);
  });

  it("each light keeps a slow cycle (≥ 70 s) and changes at most twice per cycle", () => {
    for (const id of life.switching) {
      const { period, on } = cycleOf(id);
      expect(period).toBeGreaterThanOrEqual(MIN_PERIOD);
      expect(on).toBeGreaterThan(0.3);
      expect(on).toBeLessThan(0.7);
      let changes = 0;
      for (let t = 1; t <= period; t += 1) if (isOn(id, t) !== isOn(id, t - 1)) changes += 1;
      expect(changes).toBeLessThanOrEqual(2);
      expect(isOn(id, 17)).toBe(isOn(id, 17 + period)); // periodic
    }
    expect(litAt(life.switching, 0)).toEqual(life.switching.filter((id) => isOn(id, 0)));
  });
});

describe("turning parts in rooms (CP45)", () => {
  it("reads only well-formed spin extras", () => {
    expect(readSpin({ axis: [0, 1, 0], pivot: [1, 2, 3], rate: 0.5 })).toEqual({
      axis: [0, 1, 0],
      pivot: [1, 2, 3],
      rate: 0.5,
    });
    expect(readSpin({ axis: [0, 1, 0], pivot: [1, 2, 3], rate: 1, step: 1 })?.step).toBe(1);
    expect(readSpin({ axis: [0, 1], pivot: [1, 2, 3], rate: 1 })).toBeNull();
    expect(readSpin("spin")).toBeNull();
    expect(readSpin(null)).toBeNull();
  });

  it("turns continuously, or in whole steps (a ticking second hand)", () => {
    expect(spinAngle({ rate: 1 }, 2.5)).toBeCloseTo(2.5);
    const tick = { rate: (2 * Math.PI) / 60, step: 1 };
    expect(spinAngle(tick, 2.9)).toBeCloseTo(spinAngle(tick, 2));
    expect(spinAngle(tick, 60)).toBeCloseTo(0);
  });

  it("wraps a node in a pivot group once, so it turns about its pivot", () => {
    const room = new Group();
    const fan = new Mesh();
    fan.name = "R602_Fan";
    fan.position.set(1, 0, 0);
    fan.userData.spin = { axis: [0, 1, 0], pivot: [1, 0, 0], rate: Math.PI / 2 };
    room.add(fan);
    const list = prepareSpinners(room);
    expect(list).toHaveLength(1);
    expect(prepareSpinners(room)).toHaveLength(0); // idempotent
    expect(fan.parent?.name).toBe("R602_Fan_Pivot");
    const tip = new Object3D();
    tip.position.set(1, 0, 0); // 1 m out from the fan's centre
    fan.add(tip);
    stepSpinners(list, 1); // a quarter turn about +Y
    room.updateMatrixWorld(true);
    const p = tip.getWorldPosition(new Vector3());
    expect(p.x).toBeCloseTo(1);
    expect(p.z).toBeCloseTo(-1);
  });
});
