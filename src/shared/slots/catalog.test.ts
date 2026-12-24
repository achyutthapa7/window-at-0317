import { describe, expect, it } from "vitest";
import { BUILDING_SLOTS } from "./building.generated";
import { ALL_SLOT_COUNT, CATALOG_SEED, hash, NEVER_STORY_COUNT, STORY_SLOTS } from "./catalog";

/** The §5.2 rule, re-derived independently of Blender: one never-story slot per floor,
 * then the rest by seed. Guards the Python and TypeScript implementations from drifting. */
function neverOf(slots: typeof BUILDING_SLOTS, count: number): Set<string> {
  const ranked = [...slots].sort((a, b) => hash(CATALOG_SEED + a.id) - hash(CATALOG_SEED + b.id));
  const chosen = new Set<string>();
  for (let floor = 1; floor <= 11; floor += 1)
    chosen.add(ranked.find((s) => s.floor === floor)!.id);
  for (const s of ranked) {
    if (chosen.size >= count) break;
    chosen.add(s.id);
  }
  return chosen;
}
/** Facades A + B keep their pre-CP37 set exactly; rear facade C has its own (one per floor). */
function neverStory(): Set<string> {
  const front = BUILDING_SLOTS.filter((s) => s.facade !== "C");
  const rear = BUILDING_SLOTS.filter((s) => s.facade === "C");
  return new Set([...neverOf(front, NEVER_STORY_COUNT), ...neverOf(rear, 11)]);
}

describe("slot catalog (generated from the GLB)", () => {
  it("has 242 slots, 216 story-eligible, ordered facade → floor → bay", () => {
    expect(ALL_SLOT_COUNT).toBe(242);
    expect(STORY_SLOTS).toHaveLength(216);
    expect(STORY_SLOTS[0]!.id).toBe(STORY_SLOTS.find((s) => s.facade === "A" && s.floor === 1)!.id);
    expect(STORY_SLOTS.at(-1)!.facade).toBe("C");
  });

  it("matches the §5.2 never-story rule computed in TypeScript", () => {
    const never = neverStory();
    for (const s of BUILDING_SLOTS) expect(s.storyEligible, s.id).toBe(!never.has(s.id));
  });

  it("lights 20–30% of slots in the static pattern (spec §7)", () => {
    const lit = BUILDING_SLOTS.filter((s) => s.lit).length / BUILDING_SLOTS.length;
    expect(lit).toBeGreaterThanOrEqual(0.2);
    expect(lit).toBeLessThanOrEqual(0.3);
  });
});
