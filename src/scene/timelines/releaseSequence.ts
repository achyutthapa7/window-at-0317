import type { HeroLightState } from "@/scene/materials/windowLight";

/**
 * The 03:17 release (guide §9), for the new current window. Pure: the hero light
 * state at `t` seconds after a server-confirmed new cycle arrives in a live scene.
 *
 * 0–2.5 s: the previous window cools to `archived` (its instance state) while the new
 * one stays dark (includes the 1 s pause) · one small lamp flicker · then the hero
 * approaches `current` with its own easing (the warm-up), ~6–7 s in all.
 * Reduced motion: straight to `current`.
 */
export const RELEASE = {
  lightOn: 2.5,
  flickerOff: 2.62,
  flickerOn: 2.8,
  /** After this the sequence is over and the state is plain `current`. */
  end: 7,
} as const;

export function releaseLight(t: number, reduced: boolean): HeroLightState {
  if (reduced || t >= RELEASE.flickerOn) return "current";
  if (t < RELEASE.lightOn) return "dormant";
  return t < RELEASE.flickerOff ? "current" : "dormant";
}
