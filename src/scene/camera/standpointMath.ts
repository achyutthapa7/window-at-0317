/**
 * Room look-around (07 §2, CP39): pure maths. Each standpoint has a base view; the
 * visitor's look offset is clamped to ±70° yaw and ±35° pitch around it. Room-local
 * space: yaw 0 looks out of the window (+Z), positive yaw turns towards +X.
 */
export type Look = { yaw: number; pitch: number };
export type Vec3 = [number, number, number];

export const LOOK = { yaw: 70, pitch: 35 } as const;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const rad = (d: number) => (d * Math.PI) / 180;

/** Clamp a look offset to the standpoint's cone. */
export function clampLook(offset: Look): Look {
  return {
    yaw: clamp(offset.yaw, -LOOK.yaw, LOOK.yaw),
    pitch: clamp(offset.pitch, -LOOK.pitch, LOOK.pitch),
  };
}

/** Unit view direction for an absolute yaw/pitch (degrees). */
export function forward(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(rad(pitch));
  return [Math.sin(rad(yaw)) * c, Math.sin(rad(pitch)), Math.cos(rad(yaw)) * c];
}

/** The room-local eye and look-at point for a standpoint and a (clamped) offset. */
export function viewFor(
  position: readonly [number, number, number],
  base: Look,
  offset: Look,
): { eye: Vec3; target: Vec3 } {
  const o = clampLook(offset);
  // Absolute pitch also stays within ±80° so the view never flips over the pole.
  const pitch = clamp(base.pitch + o.pitch, -80, 80);
  const f = forward(base.yaw + o.yaw, pitch);
  const eye: Vec3 = [position[0], position[1], position[2]];
  return { eye, target: [eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]] };
}

/** Drag pixels → look degrees (0.2°/px; dragging right looks right). */
export const LOOK_DEG_PER_PX = 0.2;
