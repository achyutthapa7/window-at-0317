/**
 * Hero window light states (guide §5, §8): dormant → expectant → current → open.
 * Pure: targets per state and frame-rate-independent easing toward them. CP09's GSAP
 * timelines drive the same channels for the cinematic beats.
 */
export type HeroLightState = "dormant" | "expectant" | "current" | "open";

export type HeroChannels = {
  /** Multiplier on the room's baked lightmap. */
  room: number;
  /** Lamp shade glow and the dynamic point light, relative to "current". */
  lamp: number;
  /** Facade spill card opacity. */
  spill: number;
  /** Curtains: 0 closed → 1 fully gathered. */
  curtain: number;
  /** Left casement opening angle in degrees (guide §8: 25–40°). */
  leaf: number;
};

export const TARGETS: Record<HeroLightState, HeroChannels> = {
  dormant: { room: 0.04, lamp: 0, spill: 0, curtain: 0, leaf: 0 },
  expectant: { room: 0.18, lamp: 0.12, spill: 0.12, curtain: 0.15, leaf: 0 },
  current: { room: 1, lamp: 1, spill: 1, curtain: 0.6, leaf: 0 },
  // "The interior light swells 20%" and the casement swings (guide §8, beat 3). The
  // facade spill card is a street-distance cue; at the window it would veil the room
  // and over-light the reveals (G1 review), so it fades out.
  open: { room: 1.2, lamp: 1.2, spill: 0, curtain: 0.85, leaf: 32 },
};

/** Breathing for "expectant": very slow, dark → faint (period ~18 s). */
export function breathe(seconds: number): number {
  return 0.5 + 0.5 * Math.sin((seconds * 2 * Math.PI) / 18);
}

/**
 * Exponential approach toward `target` with time constant `tau` seconds; identical
 * results whatever the frame rate. `tau = 0` (reduced motion) jumps immediately.
 */
export function approach(
  current: HeroChannels,
  target: HeroChannels,
  dt: number,
  tau: number,
): HeroChannels {
  if (tau <= 0) return { ...target };
  const k = 1 - Math.exp(-dt / tau);
  const out = { ...current };
  for (const key of Object.keys(target) as (keyof HeroChannels)[]) {
    out[key] = current[key] + (target[key] - current[key]) * k;
  }
  return out;
}

export function targetFor(state: HeroLightState, seconds: number, still: boolean): HeroChannels {
  const t = TARGETS[state];
  if (state !== "expectant" || still) return t;
  const b = breathe(seconds);
  return { ...t, room: t.room * b, lamp: t.lamp * b, spill: t.spill * b };
}

/**
 * CP58 (docs/09 §9): the featured window's curtains move a little, as if in a draught:
 * a slow breath of at most ±0.035 on the curtain channel, about every 11 s. Nothing
 * moves with reduced motion. Pure, for the hero rig.
 */
export function curtainBreath(curtain: number, seconds: number, still: boolean): number {
  if (still) return curtain;
  const breath = 0.035 * Math.sin(seconds * 0.57) * (0.6 + 0.4 * Math.sin(seconds * 0.23));
  return Math.min(1, Math.max(0, curtain + breath));
}
