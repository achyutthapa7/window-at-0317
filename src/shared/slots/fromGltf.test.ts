import { describe, expect, it } from "vitest";
import { slotsFromGltf } from "./fromGltf";

const node = (name: string, extras: Record<string, unknown>) => ({ name, extras });
const ok = {
  facade: "A",
  floor: 3,
  bay: 2,
  type: "loggia",
  frame: "steel",
  storyEligible: true,
  lit: true,
  kelvin: 2900,
};

describe("slotsFromGltf", () => {
  it("reads slot locators with their extras, sorted, and ignores other nodes", () => {
    const slots = slotsFromGltf({
      nodes: [
        node("BLD_Frame", {}),
        node("WIN_F03_B02_A", ok),
        node("WIN_F01_B04_B", {
          ...ok,
          facade: "B",
          floor: 1,
          bay: 4,
          type: "standard",
          frame: "wood",
          lit: false,
          kelvin: 0,
        }),
      ],
    });
    expect(slots.map((s) => s.id)).toEqual(["WIN_F01_B04_B", "WIN_F03_B02_A"]);
    expect(slots[1]).toEqual({ id: "WIN_F03_B02_A", ...ok });
  });

  it("rejects malformed names, unknown frames and extras that contradict the name", () => {
    expect(() => slotsFromGltf({ nodes: [node("WIN_F12_B01_A", ok)] })).toThrow(
      /bad slot node name/,
    );
    expect(() =>
      slotsFromGltf({ nodes: [node("WIN_F03_B02_A", { ...ok, frame: "brass" })] }),
    ).toThrow(/bad frame/);
    expect(() => slotsFromGltf({ nodes: [node("WIN_F03_B02_A", { ...ok, floor: 4 })] })).toThrow(
      /disagree/,
    );
  });

  it("rejects duplicates", () => {
    expect(() =>
      slotsFromGltf({ nodes: [node("WIN_F03_B02_A", ok), node("WIN_F03_B02_A", ok)] }),
    ).toThrow(/duplicate/);
  });
});
