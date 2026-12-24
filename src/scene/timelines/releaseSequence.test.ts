import { describe, expect, it } from "vitest";
import { coolAt, RELEASE, releaseLight } from "./releaseSequence";

describe("releaseLight", () => {
  it("stays dark, flickers once, then is current", () => {
    expect(releaseLight(0, false)).toBe("dormant");
    expect(releaseLight(2.4, false)).toBe("dormant");
    expect(releaseLight(2.55, false)).toBe("current");
    expect(releaseLight(2.7, false)).toBe("dormant");
    expect(releaseLight(RELEASE.flickerOn, false)).toBe("current");
    expect(releaseLight(100, false)).toBe("current");
  });

  it("flickers exactly once (no strobe)", () => {
    let switches = 0;
    let prev = releaseLight(0, false);
    for (let t = 0; t < RELEASE.end; t += 0.01) {
      const s = releaseLight(t, false);
      if (s !== prev) switches++;
      prev = s;
    }
    expect(switches).toBe(3); // on, off, on
  });

  it("reduced motion goes straight to current", () => {
    expect(releaseLight(0, true)).toBe("current");
  });
});

describe("coolAt (CP19)", () => {
  it("dims the previous window smoothly before the new one lights", () => {
    expect(coolAt(0, false)).toBe(0);
    expect(coolAt(RELEASE.lightOn / 2, false)).toBeCloseTo(0.5, 5);
    expect(coolAt(RELEASE.lightOn, false)).toBe(1);
    expect(coolAt(100, false)).toBe(1);
    let prev = -1;
    for (let t = 0; t <= RELEASE.lightOn; t += 0.05) {
      const c = coolAt(t, false);
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
  });

  it("reduced motion is archived at once", () => {
    expect(coolAt(0, true)).toBe(1);
  });
});
