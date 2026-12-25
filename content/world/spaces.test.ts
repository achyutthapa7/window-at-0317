import { describe, expect, it } from "vitest";
import { STORY_SLOTS, parseSlot } from "@/shared/slots/catalog";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import { SPACES } from "./spaces";
import { DISCOVERIES } from "./discoveries";
import { doorOf, DOORS } from "./doors";
import { isRoomId, LOCKED_SPACES, ROOM_STAGES } from "./stage";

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

  it("rooms have 2–6 standpoints with unique ids, clamped angles and DOM labels", () => {
    for (const [id, stage] of rooms) {
      const ids = stage.standpoints.map((s) => s.id);
      expect(ids.length).toBeGreaterThanOrEqual(2);
      // 07 §2 asked for 2–4; the real-rooms brief (§3, CP50) adds the window entry and corners.
      expect(ids.length).toBeLessThanOrEqual(6);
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

  it("unknown ids are rejected; 307 is a room that starts locked (CP44)", () => {
    expect(isRoomId("toString")).toBe(false);
    expect(isRoomId("307")).toBe(true);
    expect([...LOCKED_SPACES]).toEqual(["307"]);
  });

  it("every locked space has a door in another space, with a real discovery (CP44)", () => {
    for (const space of LOCKED_SPACES) {
      const door = DOORS[space];
      expect(door).toBeDefined();
      expect(door!.from).not.toBe(space);
      expect(LOCKED_SPACES.has(door!.from)).toBe(false);
      const d = DISCOVERIES.find((x) => x.id === door!.discovery);
      expect(d?.space).toBe(door!.from);
      expect(doorOf(door!.discovery)).toEqual({ space, door });
      // Something in the building opens it.
      const opens = DISCOVERIES.some((x) =>
        x.effects?.some((e) => e.type === "unlock" && e.space === space),
      );
      expect(opens).toBe(true);
    }
    expect(doorOf("602-clock")).toBeNull();
  });
});
