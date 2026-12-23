import { describe, expect, it } from "vitest";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import { baseStates, resolveStates, STATE_CODE } from "./slotStates";

describe("slot states", () => {
  it("starts from the baked lived-in pattern", () => {
    const base = baseStates();
    expect(Object.keys(base)).toHaveLength(143);
    for (const s of BUILDING_SLOTS) expect(base[s.id]).toBe(s.lit ? "inhabited" : "dark");
  });

  it("lets story states override ambient life, and renders removed as dark", () => {
    const lit = BUILDING_SLOTS.find((s) => s.lit)!.id;
    const states = resolveStates({ [lit]: "current", WIN_F05_B05_A: "removed" });
    expect(states[lit]).toBe("current");
    expect(STATE_CODE[states.WIN_F05_B05_A!]).toBe(STATE_CODE.dark);
  });
});
