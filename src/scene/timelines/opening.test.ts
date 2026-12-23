import { gsap } from "gsap";
import { afterEach, describe, expect, it } from "vitest";
import { sequence } from "@/scene/interaction/sequence";
import { BEATS, phaseAt } from "./beats";
import { createOpening } from "./opening";

/** Drive GSAP's clock by hand: deterministic, no real waiting. */
function advance(seconds: number) {
  const step = 1 / 60;
  for (let t = 0; t < seconds; t += step) gsap.ticker.tick();
}

describe("opening timeline", () => {
  let dispose: (() => void) | null = null;
  afterEach(() => dispose?.());

  it("runs select → approach → open → reading, then back → returning → idle", () => {
    const o = createOpening(false);
    dispose = o.dispose;
    expect(sequence.get()).toEqual({ phase: "idle", heroOpen: false });
    sequence.select();
    o.timeline.time(1.0);
    expect(sequence.get()).toEqual({ phase: "approaching", heroOpen: false });
    expect(sequence.path).toBeGreaterThan(0);
    expect(sequence.path).toBeLessThan(1);
    o.timeline.time(2.4);
    expect(sequence.get().heroOpen).toBe(true);
    o.timeline.time(BEATS.end);
    expect(sequence.get()).toEqual({ phase: "reading", heroOpen: true });
    expect(sequence.path).toBe(1);
    sequence.back();
    o.timeline.time(2.0);
    expect(sequence.get()).toEqual({ phase: "returning", heroOpen: false });
    o.timeline.time(0);
    expect(sequence.get().phase).toBe("idle");
    expect(sequence.path).toBe(0);
  });

  it("reverses cleanly from mid-approach and returns faster than it came", () => {
    const o = createOpening(false);
    dispose = o.dispose;
    sequence.select();
    o.timeline.time(1.2);
    const at = sequence.path;
    sequence.back();
    expect(o.timeline.reversed()).toBe(true);
    expect(Math.abs(o.timeline.timeScale())).toBeCloseTo(BEATS.end / BEATS.returnSeconds);
    advance(0.1);
    expect(sequence.path).toBeLessThanOrEqual(at); // retraces, never jumps forward
  });

  it("uses only a 250 ms cross-fade with reduced motion (no flight)", () => {
    const o = createOpening(true);
    dispose = o.dispose;
    expect(o.timeline.duration()).toBeCloseTo(BEATS.reducedSeconds);
    sequence.select();
    o.timeline.time(BEATS.reducedSeconds);
    expect(sequence.get()).toEqual({ phase: "reading", heroOpen: true });
    expect(sequence.path).toBe(0);
  });

  it("derives the phase from time alone", () => {
    expect(phaseAt(0, false, false)).toBe("idle");
    expect(phaseAt(2.9, false, false)).toBe("approaching");
    expect(phaseAt(3.0, false, false)).toBe("reading");
    expect(phaseAt(1, true, false)).toBe("returning");
  });
});
