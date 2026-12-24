import { describe, expect, it } from "vitest";
import { STORY_SLOTS, parseSlot } from "@/shared/slots/catalog";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import { SPACES } from "./spaces";
import { isRoomId, ROOM_STAGES } from "./stage";

describe("world spaces", () => {
  const rooms = Object.entries(ROOM_STAGES);

  it("every room's window is a real never-story slot; shared spaces have their own locator", () => {
    const story = new Set(STORY_SLOTS.map((s) => s.id));
    const all = new Set(BUILDING_SLOTS.map((s) => s.id));
    for (const [id, stage] of rooms) {
      if (stage.anchor.startsWith("SPACE_")) {
        // CP43: checked against the building GLB by `npm run art:check` (check_nodes.ts).
        expect(stage.anchor).toBe(`SPACE_${id.toUpperCase()}`);
        continue;
      }
      expect(parseSlot(stage.anchor)).not.toBeNull();
      expect(all.has(stage.anchor)).toBe(true);
      expect(story.has(stage.anchor)).toBe(false);
    }
  });

  it("rooms have 2–4 standpoints with unique ids, clamped angles and DOM labels", () => {
    for (const [id, stage] of rooms) {
      const ids = stage.standpoints.map((s) => s.id);
      expect(ids.length).toBeGreaterThanOrEqual(2);
      expect(ids.length).toBeLessThanOrEqual(4);
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of stage.standpoints) {
        // A base view may look up (the stairwell's well); look-around adds ±35° and
        // viewFor keeps the absolute pitch within ±80° (CP43).
        expect(Math.abs(s.pitch)).toBeLessThanOrEqual(60);
        expect(s.position[2]).toBeLessThan(0); // inside: behind the window plane
      }
      expect(isRoomId(id)).toBe(true);
      expect(Object.keys(SPACES[id as keyof typeof SPACES].standpoints).sort()).toEqual(
        [...ids].sort(),
      );
    }
  });

  it("unknown ids are rejected", () => {
    expect(isRoomId("307")).toBe(false); // hidden until the clue chain (CP44)
    expect(isRoomId("toString")).toBe(false);
  });
});
