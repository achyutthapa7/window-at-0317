import { describe, expect, it } from "vitest";
import { FpsSample } from "./fpsSample";

const feed = (s: FpsSample, dt: number, seconds: number) => {
  const out: number[] = [];
  for (let t = 0; t < seconds; t += dt) {
    const fps = s.push(dt);
    if (fps !== null) out.push(fps);
  }
  return out;
};

describe("FpsSample", () => {
  it("reports the average once, after the warm-up and the window", () => {
    const s = new FpsSample(2, 10);
    const out = feed(s, 1 / 30, 20);
    expect(out).toHaveLength(1);
    expect(out[0]).toBeCloseTo(30, 0);
  });

  it("reports nothing before the window is full", () => {
    expect(feed(new FpsSample(2, 10), 1 / 60, 11.5)).toEqual([]);
  });

  it("ignores pauses and zero steps", () => {
    const s = new FpsSample(0, 1);
    expect(s.push(5)).toBeNull();
    expect(s.push(0)).toBeNull();
    expect(feed(s, 0.02, 1.1)).toHaveLength(1);
  });
});
