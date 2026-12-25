/**
 * CP51 (docs/08 §6): looking closer at a thing. When a thing's panel is open inside a
 * room, the camera leans in from its standpoint toward the thing and the view narrows,
 * as a person steps up to look; it never walks, and it eases back on close. Pure maths.
 */
export type Vec3 = [number, number, number];

/** How far the eye leans: half the way, but never nearer than NEAREST metres. */
export const INSPECT = { lean: 0.5, nearest: 0.6, furthest: 1.6, narrow: 0.62 } as const;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);

/** The leaning eye for a standpoint eye and a thing's centre (both in the same space). */
export function inspectEye(eye: Vec3, target: Vec3): Vec3 {
  const d = sub(target, eye);
  const dist = len(d);
  if (dist <= INSPECT.nearest) return [...eye];
  // Lean half the way, then clamp the distance left to [nearest, furthest].
  const left = Math.min(INSPECT.furthest, Math.max(INSPECT.nearest, dist * (1 - INSPECT.lean)));
  const k = 1 - left / dist;
  return [eye[0] + d[0] * k, eye[1] + d[1] * k, eye[2] + d[2] * k];
}

/** The narrowed field of view (degrees) for a base FOV, by blend b in [0, 1]. */
export function inspectFov(fov: number, b: number): number {
  return fov * (1 - (1 - INSPECT.narrow) * Math.min(1, Math.max(0, b)));
}

export const mix = (a: Vec3, c: Vec3, b: number): Vec3 => [
  a[0] + (c[0] - a[0]) * b,
  a[1] + (c[1] - a[1]) * b,
  a[2] + (c[2] - a[2]) * b,
];
