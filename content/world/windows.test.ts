import { describe, expect, it } from "vitest";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import { ROOM_STAGES, type RoomId } from "./stage";
import { GLIMPSES, plainLine } from "./glimpses";
import {
  actionable,
  GLIMPSE_IDS,
  GLIMPSE_SLOTS,
  ROOM_BY_SLOT,
  type RoleContext,
  windowRole,
} from "./windows";

const SLOTS = new Map(BUILDING_SLOTS.map((s) => [s.id, s]));
const ALL_ROOMS = new Set(Object.keys(ROOM_STAGES) as RoomId[]);
const ctx = (over: Partial<RoleContext> = {}): RoleContext => ({
  current: null,
  archived: new Set(),
  enterable: ALL_ROOMS,
  ...over,
});

describe("the window registry (CP58)", () => {
  it("knows every authored apartment by the slot it is entered through", () => {
    expect([...ROOM_BY_SLOT.values()].sort()).toEqual(["203", "307", "404", "602", "811", "905"]);
    for (const slot of ROOM_BY_SLOT.keys()) expect(SLOTS.has(slot)).toBe(true);
  });

  it("puts every glimpse on a real, lit window that is not a room's", () => {
    const slots = Object.values(GLIMPSE_SLOTS);
    expect(new Set(slots).size).toBe(slots.length);
    for (const slot of slots) {
      expect(SLOTS.get(slot)?.lit, slot).toBe(true);
      expect(ROOM_BY_SLOT.has(slot), slot).toBe(false);
    }
    // Spread over the three facades.
    expect(new Set(slots.map((s) => SLOTS.get(s)?.facade))).toEqual(new Set(["A", "B", "C"]));
  });

  it("has words for every glimpse, and only for them", () => {
    expect(Object.keys(GLIMPSES).sort()).toEqual([...GLIMPSE_IDS].sort());
    for (const g of Object.values(GLIMPSES)) {
      expect(g.title.length).toBeGreaterThan(5);
      expect(g.body.length).toBeGreaterThan(80);
    }
  });

  it("gives every window of the building a role", () => {
    const kinds = new Map<string, number>();
    for (const s of BUILDING_SLOTS) {
      const k = windowRole(s.id, ctx()).kind;
      kinds.set(k, (kinds.get(k) ?? 0) + 1);
    }
    expect(kinds.get("room")).toBe(6);
    expect(kinds.get("glimpse")).toBe(GLIMPSE_IDS.length);
    expect(kinds.get("plain")).toBe(BUILDING_SLOTS.length - 6 - GLIMPSE_IDS.length);
  });

  it("lets today's window and the archive win over every tier", () => {
    const glimpse = GLIMPSE_SLOTS.cat;
    expect(windowRole(glimpse, ctx({ current: glimpse }))).toEqual({ kind: "current" });
    expect(windowRole(glimpse, ctx({ archived: new Set([glimpse]) }))).toEqual({
      kind: "archived",
    });
    expect(windowRole(glimpse, ctx())).toEqual({ kind: "glimpse", glimpse: "cat" });
  });

  it("enters a room only when it can be entered now (a locked 307 is a plain window)", () => {
    const slot = ROOM_STAGES["307"].anchor;
    expect(windowRole(slot, ctx())).toEqual({ kind: "room", room: "307" });
    expect(windowRole(slot, ctx({ enterable: new Set<RoomId>(["602"]) }))).toEqual({
      kind: "plain",
    });
  });

  it("makes only plain windows inert to a click", () => {
    expect(actionable({ kind: "plain" })).toBe(false);
    expect(actionable({ kind: "current" })).toBe(true);
    expect(actionable({ kind: "glimpse", glimpse: "cat" })).toBe(true);
  });

  it("words a plain window the same way every time, by whether it is lit", () => {
    const a = plainLine("WIN_F05_B05_A", true);
    expect(plainLine("WIN_F05_B05_A", true)).toBe(a);
    expect(plainLine("WIN_F05_B05_A", false)).not.toBe(a);
    const lines = new Set(BUILDING_SLOTS.map((s) => plainLine(s.id, false)));
    expect(lines.size).toBeGreaterThan(1);
  });
});
