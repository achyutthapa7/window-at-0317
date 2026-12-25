/**
 * CP54 (docs/08 §9): what each space sounds like, as data for the browser's synth
 * (src/features/sound/sound.ts). Beds loop while the visitor is in the space and sound
 * is on; shots play once with a "listen" item. Levels are gains (0..1): quiet.
 */
export type Recipe = {
  level: number;
  noise?: { type: BiquadFilterType; freq: number; q?: number };
  tones?: readonly number[];
  tick?: { hz: number; every: number };
};

export const AMBIENCE: Readonly<Record<string, Recipe>> = {
  // A fan turning, the fridge in the next flat: a low hum and a little air.
  "602": { level: 0.05, noise: { type: "lowpass", freq: 320 }, tones: [55] },
  // The loud wall clock: one tick a second over a quiet room.
  "404": { level: 0.06, noise: { type: "lowpass", freq: 200 }, tick: { hz: 2200, every: 1 } },
  // Rain beyond the glass, paper, the radiator.
  "811": { level: 0.05, noise: { type: "bandpass", freq: 1800, q: 0.4 } },
  // The safelight's transformer hum.
  "203": { level: 0.04, tones: [100, 200], noise: { type: "lowpass", freq: 150 } },
  // Static on the set, even off: the room is never quite silent.
  "905": { level: 0.06, noise: { type: "bandpass", freq: 2600, q: 1.2 }, tones: [61] },
  "307": { level: 0.03, noise: { type: "lowpass", freq: 260 } },
  stairwell: { level: 0.05, noise: { type: "lowpass", freq: 500 } },
  rooftop: { level: 0.07, noise: { type: "lowpass", freq: 900 } },
};

/** One-shots: [frequency in Hz, start in s, length in s]. */
export const SHOTS: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = {
  // Three falling chimes, then the four tones of "one seven, zero three".
  numbers: [
    [988, 0, 0.5],
    [784, 0.45, 0.5],
    [659, 0.9, 0.7],
    [440, 2.0, 0.25],
    [523, 2.6, 0.25],
    [330, 3.4, 0.25],
    [392, 4.0, 0.25],
  ],
};
