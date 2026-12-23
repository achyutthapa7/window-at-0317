import { CatmullRomCurve3, Vector3 } from "three";
import { establishingFor, type Shot } from "./shots";

/** A camera pose: a shot with a free target (pitch allowed when shift is 0). */
export type Pose = Shot;

/** Current slot's placement (world metres), published by the building. */
export type SlotFrame = { center: [number, number, number]; normal: [number, number, number] };

const v = (a: readonly number[]) => new Vector3(a[0], a[1], a[2]);
const arr = (p: Vector3): [number, number, number] => [p.x, p.y, p.z];

/**
 * Spec §10 `current`: the establishing camera eased toward the current slot's region,
 * at about 70% of the establishing distance, still lens-shifted (verticals vertical).
 */
export function currentShot(slot: SlotFrame, aspect: number): Pose {
  const base = establishingFor(aspect);
  const eye = v(base.position);
  const centre = v(slot.center);
  const towards = eye.clone().lerp(new Vector3(centre.x, eye.y, centre.z), 0.3);
  const mobile = aspect < 1;
  return {
    position: arr(towards),
    target: [centre.x, towards.y, centre.z],
    fov: mobile ? 54 : 40,
    shift: base.shift,
  };
}

/** Spec §10 `window:<slot>`: 2.6 m along the outward normal, 0.25 m below, no shift. */
export function windowShot(slot: SlotFrame, aspect: number): Pose {
  const centre = v(slot.center);
  const eye = centre.clone().addScaledVector(v(slot.normal), 2.6);
  eye.y -= 0.25;
  return { position: arr(eye), target: slot.center, fov: aspect < 1 ? 60 : 42, shift: 0 };
}

/**
 * The approach (guide §8 beat 2): a Catmull-Rom path that rises gently to sill height,
 * no overshoot (centripetal). `t` is already eased by the timeline.
 */
export function approachPath(from: Pose, to: Pose): (t: number) => Pose {
  const a = v(from.position);
  const b = v(to.position);
  const mid = a.clone().lerp(b, 0.55);
  mid.y = a.y + (b.y - a.y) * 0.8; // most of the climb happens in the first half
  const curve = new CatmullRomCurve3([a, mid, b], false, "centripetal");
  const fromAim = v(from.target);
  const toAim = v(to.target);
  return (t: number) => {
    const k = Math.min(1, Math.max(0, t));
    const aim = fromAim.clone().lerp(toAim, smooth(Math.min(1, k * 1.4)));
    return {
      position: arr(curve.getPoint(k)),
      target: arr(aim),
      fov: from.fov + (to.fov - from.fov) * k,
      shift: from.shift + (to.shift - from.shift) * smooth(k),
    };
  };
}

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Idle drift (spec §10): ±5 cm position and ±0.3° on a 20 s loop. Zero when still. */
export function drift(
  seconds: number,
  still: boolean,
): { offset: [number, number, number]; yawDeg: number } {
  if (still) return { offset: [0, 0, 0], yawDeg: 0 };
  const w = (2 * Math.PI) / 20;
  return {
    offset: [
      0.05 * Math.sin(w * seconds),
      0.03 * Math.sin(2 * w * seconds + 1),
      0.05 * Math.cos(w * seconds),
    ],
    yawDeg: 0.3 * Math.sin(w * seconds + 0.5),
  };
}

/** Pointer parallax (desktop only), clamped to ±0.6° (spec §10). Pointer in −1..1. */
export function parallaxDeg(
  pointer: { x: number; y: number },
  enabled: boolean,
): { yaw: number; pitch: number } {
  if (!enabled) return { yaw: 0, pitch: 0 };
  const c = (n: number) => Math.max(-1, Math.min(1, n)) * 0.6;
  return { yaw: -c(pointer.x), pitch: c(pointer.y) };
}

/** Poster frame aspects (CP11): desktop 16:9, portrait 414×896. */
export const POSTER_ASPECT = { desktop: 16 / 9, portrait: 414 / 896 } as const;
export const posterAspectFor = (aspect: number) =>
  aspect < 1 ? POSTER_ASPECT.portrait : POSTER_ASPECT.desktop;

/**
 * Makes the camera crop exactly like the poster's `object-fit: cover` (CP11), so the
 * poster → canvas cross-fade has no jump. Narrower than the frame: the vertical FOV is
 * kept and the sides crop (three's default). Wider: the frame is scaled to the width
 * and its top and bottom crop, so the vertical FOV shrinks, and the lens shift, given
 * in frame heights, grows in visible heights.
 */
export function coverView(
  fov: number,
  shift: number,
  aspect: number,
  frameAspect: number,
): { fov: number; shift: number } {
  if (aspect <= frameAspect) return { fov, shift };
  const k = frameAspect / aspect; // visible height / frame height
  const half = Math.atan(Math.tan(((fov / 2) * Math.PI) / 180) * k);
  return { fov: (2 * half * 180) / Math.PI, shift: shift / k };
}
