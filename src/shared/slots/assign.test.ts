import { describe, expect, it } from "vitest";
import { addCycleDays } from "@/shared/time/cycle";
import { assignSlot } from "./assign";
import { ALL_SLOT_COUNT, parseSlot, STORY_SLOTS } from "./catalog";

describe("slot catalog (BUILDING_SPEC §5.2)", () => {
  it("has 143 slots, 128 story-eligible, with lived-in slots on every floor", () => {
    expect(ALL_SLOT_COUNT).toBe(143);
    expect(STORY_SLOTS).toHaveLength(128);
    for (let floor = 1; floor <= 11; floor += 1) {
      const onFloor = STORY_SLOTS.filter((s) => s.floor === floor).length;
      expect(onFloor).toBeLessThan(13); // 13 slots per floor, at least one kept back
    }
  });
});

describe("assignSlot (§5.3)", () => {
  it("is deterministic and prefers the launch band", () => {
    const input = { cycleDate: "2027-01-01", recent: [], used: new Set<string>(), cycleIndex: 0 };
    const slot = assignSlot(input);
    expect(assignSlot(input)).toBe(slot);
    const s = parseSlot(slot!)!;
    expect(s.facade).toBe("A");
    expect(s.floor).toBeGreaterThanOrEqual(3);
    expect(s.floor).toBeLessThanOrEqual(9);
  });

  it("never reuses a slot and keeps away from the last three", () => {
    const used = new Set<string>();
    const recent: string[] = [];
    let date = "2027-01-01";
    for (let i = 0; i < 128; i += 1) {
      const slot = assignSlot({ cycleDate: date, recent, used, cycleIndex: i });
      expect(slot).not.toBeNull();
      expect(used.has(slot!)).toBe(false);
      if (i < 60) {
        const s = parseSlot(slot!)!;
        for (const r of recent.slice(-3).map((x) => parseSlot(x)!)) {
          const close =
            r.facade === s.facade &&
            Math.abs(r.floor - s.floor) <= 2 &&
            Math.abs(r.bay - s.bay) <= 2;
          expect(close).toBe(false);
        }
      }
      used.add(slot!);
      recent.push(slot!);
      date = addCycleDays(date, 1);
    }
    // Capacity reached: nothing left to assign.
    expect(assignSlot({ cycleDate: date, recent, used, cycleIndex: 128 })).toBeNull();
  });
});
