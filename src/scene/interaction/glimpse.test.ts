import { afterEach, describe, expect, it } from "vitest";
import { glimpse } from "./glimpse";

afterEach(() => glimpse.set({ id: null, phase: "closed" }));

describe("glimpse (CP58)", () => {
  it("without the live scene, opens straight to its words and closes at once", () => {
    glimpse.open("cat");
    expect(glimpse.get()).toEqual({ id: "cat", phase: "there" });
    expect(glimpse.active()).toBe(true);
    glimpse.open("chess"); // one at a time
    expect(glimpse.get().id).toBe("cat");
    glimpse.close();
    expect(glimpse.get()).toEqual({ id: null, phase: "closed" });
    expect(glimpse.active()).toBe(false);
  });

  it("with a director, flies first and steps back before closing", () => {
    const detach = glimpse.attach();
    glimpse.open("piano");
    expect(glimpse.get().phase).toBe("going");
    glimpse.close();
    expect(glimpse.get().phase).toBe("back");
    glimpse.close(); // already on its way back
    expect(glimpse.get().phase).toBe("back");
    detach();
    expect(glimpse.get()).toEqual({ id: null, phase: "closed" });
  });
});
