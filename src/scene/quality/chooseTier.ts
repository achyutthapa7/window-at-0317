import type { Tier } from "@/scene/tier";

/** Device signals for the initial tier choice (guide §6). */
export type DeviceSignals = {
  webgl2: boolean;
  /** detect-gpu tier 0–3, or null when the GPU is unknown to its benchmarks. */
  gpuTier: number | null;
  mobile: boolean;
  /** navigator.deviceMemory in GB (Chromium only), or null. */
  deviceMemory: number | null;
  /** The visitor chose "simple mode" (CP11) or the browser asks to save data. */
  simple: boolean;
};

export type TierChoice = Tier | "static";

/**
 * Guide §6 detection table:
 * high = WebGL2, GPU tier ≥ 2, desktop; medium = WebGL2, GPU tier 1–2;
 * low = mobile or GPU tier ≤ 1; static = no WebGL2 or simple mode.
 * Unknown GPUs are treated as medium on desktop and low on mobile (cautious, never
 * high: the guard can only step down, so starting too high costs a visible stutter).
 */
export function chooseTier(s: DeviceSignals): TierChoice {
  if (!s.webgl2 || s.simple) return "static";
  if (s.gpuTier === 0) return s.mobile ? "static" : "low";
  if (s.mobile) return "low";
  if (s.deviceMemory !== null && s.deviceMemory <= 4)
    return s.gpuTier !== null && s.gpuTier >= 2 ? "medium" : "low";
  if (s.gpuTier === null) return "medium";
  return s.gpuTier >= 2 ? "high" : "medium";
}

/** Step-down order of the runtime guard (never up during a session). */
export function stepDown(tier: Tier): Tier | null {
  return tier === "high" ? "medium" : tier === "medium" ? "low" : null;
}

/** FPS below which a tier counts as struggling (guide §6 targets 60 / 45–60 / 30+). */
export const FLOOR_FPS: Record<Tier, number> = { high: 50, medium: 40, low: 26 };

/**
 * Frame guard (pure): feed frame times; it reports a step-down once FPS has stayed
 * under the tier's floor for `window` seconds. A 1 s warm-up after (re)starts ignores
 * shader compiles and texture uploads.
 */
export class FrameGuard {
  private under = 0;
  private warm = 0;
  private avg = 1 / 60;

  constructor(
    private tier: Tier,
    private readonly window = 3,
  ) {}

  setTier(tier: Tier) {
    this.tier = tier;
    this.under = 0;
    this.warm = 0;
  }

  /** Returns true when the tier should step down now. */
  push(dt: number): boolean {
    if (dt <= 0 || dt > 1) return false; // tab switches, debugger pauses
    this.warm += dt;
    this.avg += (dt - this.avg) * 0.1; // ~10-frame smoothing
    if (this.warm < 1) return false;
    this.under = 1 / this.avg < FLOOR_FPS[this.tier] ? this.under + dt : 0;
    return this.under >= this.window;
  }
}
