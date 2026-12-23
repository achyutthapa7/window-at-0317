import { describe, expect, it } from "vitest";
import { chooseTier, FrameGuard, stepDown, type DeviceSignals } from "./chooseTier";

const desktop: DeviceSignals = {
  webgl2: true,
  gpuTier: 3,
  mobile: false,
  deviceMemory: 8,
  simple: false,
};

describe("tier choice (guide §6)", () => {
  it("follows the detection table", () => {
    expect(chooseTier(desktop)).toBe("high");
    expect(chooseTier({ ...desktop, gpuTier: 2 })).toBe("high");
    expect(chooseTier({ ...desktop, gpuTier: 1 })).toBe("medium");
    expect(chooseTier({ ...desktop, gpuTier: 3, mobile: true })).toBe("low");
    expect(chooseTier({ ...desktop, webgl2: false })).toBe("static");
    expect(chooseTier({ ...desktop, simple: true })).toBe("static");
  });

  it("is cautious with unknown GPUs and small memory", () => {
    expect(chooseTier({ ...desktop, gpuTier: null })).toBe("medium");
    expect(chooseTier({ ...desktop, gpuTier: null, deviceMemory: 4 })).toBe("low");
    expect(chooseTier({ ...desktop, gpuTier: 0 })).toBe("low");
    expect(chooseTier({ ...desktop, gpuTier: 0, mobile: true })).toBe("static");
  });

  it("only ever steps down", () => {
    expect(stepDown("high")).toBe("medium");
    expect(stepDown("medium")).toBe("low");
    expect(stepDown("low")).toBeNull();
  });
});

describe("frame guard", () => {
  const run = (g: FrameGuard, fps: number, seconds: number) => {
    let fired = false;
    for (let t = 0; t < seconds; t += 1 / fps) fired = g.push(1 / fps) || fired;
    return fired;
  };

  it("steps down after ~3 s under the floor, not before", () => {
    expect(run(new FrameGuard("high"), 30, 3.5)).toBe(false); // 1 s warm-up + 2.5 s
    expect(run(new FrameGuard("high"), 30, 4.5)).toBe(true);
  });

  it("does not fire at target, and resets on a good stretch", () => {
    expect(run(new FrameGuard("high"), 60, 10)).toBe(false);
    const g = new FrameGuard("medium");
    run(g, 30, 3);
    run(g, 60, 1);
    expect(run(g, 30, 2.5)).toBe(false);
  });

  it("ignores pauses longer than a second", () => {
    const g = new FrameGuard("high");
    expect(g.push(5)).toBe(false);
  });
});
