/**
 * Window-opening beats (guide §8), in seconds. Pure: the phase follows from the
 * timeline's time and direction, so it is the same however the playhead got there
 * (played, reversed mid-way, or scrubbed).
 */
export const BEATS = {
  approachStart: 0.2,
  approachEnd: 2.6,
  open: 2.2,
  handoff: 3.0,
  end: 4.0,
  /** Return runs the same timeline backwards in about 2.5 s (beat 5). */
  returnSeconds: 2.5,
  /** Reduced motion: a 250 ms cross-fade, no camera flight. */
  reducedSeconds: 0.25,
} as const;

export type Phase = "idle" | "approaching" | "reading" | "returning";

export function phaseAt(time: number, reversed: boolean, reduced: boolean): Phase {
  const end = reduced ? BEATS.reducedSeconds : BEATS.end;
  const handoff = reduced ? 0 : BEATS.handoff;
  if (time <= 0) return "idle";
  if (reversed) return "returning";
  return time >= handoff || time >= end ? "reading" : "approaching";
}

/** The casement is open once the open beat is reached (guide §8 beat 3). With reduced
 * motion the window "simply shows as open" while reading and on return. */
export function heroOpenAt(time: number, reduced: boolean): boolean {
  return reduced ? time > 0 : time >= BEATS.open;
}
