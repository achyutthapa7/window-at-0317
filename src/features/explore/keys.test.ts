// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { ignoresKeys, orbitKey } from "./keys";

describe("orbit keys", () => {
  it("arrows orbit and + / − zoom; other keys do nothing", () => {
    expect(orbitKey("ArrowLeft")).toEqual({ dYaw: 10 });
    expect(orbitKey("ArrowRight")).toEqual({ dYaw: -10 });
    expect(orbitKey("ArrowUp")).toEqual({ dPitch: 5 });
    expect(orbitKey("ArrowDown")).toEqual({ dPitch: -5 });
    expect(orbitKey("+")!.zoom).toBeLessThan(1);
    expect(orbitKey("-")!.zoom).toBeGreaterThan(1);
    expect(orbitKey("w")).toBeNull(); // no WASD free-fly
    expect(orbitKey("Enter")).toBeNull();
  });

  it("ignores fields and modified keys", () => {
    const plain = new KeyboardEvent("keydown", { key: "ArrowLeft" });
    const input = document.createElement("input");
    const div = document.createElement("div");
    expect(ignoresKeys(input, plain)).toBe(true);
    expect(ignoresKeys(document.createElement("textarea"), plain)).toBe(true);
    expect(ignoresKeys(div, plain)).toBe(false);
    expect(
      ignoresKeys(div, new KeyboardEvent("keydown", { key: "ArrowLeft", metaKey: true })),
    ).toBe(true);
  });
});
