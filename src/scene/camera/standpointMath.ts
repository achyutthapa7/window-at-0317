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

/**
 * CP47 (07 §9): the room camera's vertical FOV. Landscape keeps 55° (CP51: was 62°, too
 * wide beside walls: it made rooms read as small, docs/ROOMS_AUDIT_AND_PLAN.md). A portrait screen
 * widens it so the room still spans at least 56° across (a narrow phone would see
 * only a sliver of wall), up to 84° so the edges do not stretch.
 */
export const ROOM_FOV = { landscape: 55, minAcross: 56, max: 84 } as const;

export function roomFov(aspect: number): number {
  if (aspect >= 1) return ROOM_FOV.landscape;
  const across = Math.tan(rad(ROOM_FOV.minAcross / 2));
  const vertical = (2 * Math.atan(across / aspect) * 180) / Math.PI;
  return Math.min(ROOM_FOV.max, Math.max(ROOM_FOV.landscape, vertical));
}

/**
 * CP47: in portrait the room's text sits over the lower part of the screen, so the
 * view is shifted down by this share of the height: the room shows above the text.
 */
export const PORTRAIT_LIFT = 0.16;

export const roomLift = (aspect: number) => (aspect < 1 ? PORTRAIT_LIFT : 0);

/** CP51: how far the visitor can zoom in a room (a factor on the field of view). */
export const ZOOM = { closest: 0.5, widest: 1 } as const;

export function clampZoom(z: number): number {
  return Math.min(ZOOM.widest, Math.max(ZOOM.closest, z));
}
