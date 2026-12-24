import { describe, expect, it } from "vitest";
import { ROOM_STAGES } from "@content/world/stage";
import { stairStops } from "./floors";

describe("the stairwell's floor picker (CP43)", () => {
  it("goes bottom to top: the mailboxes, every apartment by its window's floor, the roof", () => {
    const stops = stairStops();
    expect(stops.map((s) => s.floor)).toEqual([0, 2, 3, 3, 4, 6, 8, 9, 12]);
    expect(stops.map((s) => s.name)).toEqual([
      "Ground",
      "Floor 2",
      "Floor 3",
      "Floor 3",
      "Floor 4",
      "Floor 6",
      "Floor 8",
      "Floor 9",
      "Roof",
    ]);
    expect(stops.find((s) => s.floor === 4)).toMatchObject({ href: "/room/404" });
    expect(stops.at(-1)).toMatchObject({ href: "/room/rooftop" });
    // CP44: 307 is a stop on the third floor; the picker hides it until it is opened.
    expect(stops.filter((s) => s.floor === 3).map((s) => s.label)).toEqual([
      "The landing",
      "Apartment 307",
    ]);
  });

  it("its own landings are standpoints of the stairwell", () => {
    const own = stairStops().flatMap((s) => ("standpoint" in s ? [s.standpoint] : []));
    const ids = own.map((i) => ROOM_STAGES.stairwell.standpoints[i]?.id);
    expect(ids).toEqual(["entrance", "landing"]);
  });
});
