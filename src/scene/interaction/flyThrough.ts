import { CatmullRomCurve3, Matrix4, Vector3 } from "three";
import {
  DOOR_STANDPOINT,
  ENTRY_STANDPOINT,
  isMomentRoom,
  stageOf,
  type VisitRoom,
} from "@content/world/stage";
import { approachPath, type Pose } from "@/scene/camera/pose";
import { viewFor } from "@/scene/camera/standpointMath";

/**
 * CP50 (brief §2, §8): entering an apartment through its window. The approach flies
 * from the orbit to just outside the glass (as before), then on through the opening
 * (the casements open) to the room's `inside` standpoint, with no fade: the room is
 * drawn at its window's locator, so the building and the room line up exactly.
 * Shared spaces (the stairwell's door, the roof) keep the fade.
 */
// CP63: the moment room is always entered through its (today's) window.
export const isWindowVisit = (room: VisitRoom) =>
  isMomentRoom(room) || stageOf(room).anchor.startsWith("WIN_");

const indexOf = (room: VisitRoom, id: string) => {
  const i = stageOf(room).standpoints.findIndex((s) => s.id === id);
  return i < 0 ? 0 : i;
};
/** Where a visit through the window starts. */
export const entryIndex = (room: VisitRoom) =>
  isWindowVisit(room) ? indexOf(room, ENTRY_STANDPOINT) : 0;
/** Where an arrival by the stairs starts. */
export const doorIndex = (room: VisitRoom) => indexOf(room, DOOR_STANDPOINT);

/** The share of the flight spent outside, before the camera reaches the glass. */
export const OUTSIDE = 0.62;
/** Casements: closed until this share of the flight, fully open at OUTSIDE. */
export const OPEN_FROM = 0.4;

/** How far the room's casements are open (0..1) at flight progress `t`. */
export function casementOpen(t: number): number {
  const k = Math.min(1, Math.max(0, (t - OPEN_FROM) / (OUTSIDE - OPEN_FROM)));
  return k * k * (3 - 2 * k);
}

/** The `inside` standpoint's pose in world space, at the room camera's field of view. */
export function entryPose(room: VisitRoom, matrix: number[], fov: number): Pose {
  const stand = stageOf(room).standpoints[entryIndex(room)]!;
  const view = viewFor(
    stand.position,
    { yaw: stand.yaw, pitch: stand.pitch },
    { yaw: 0, pitch: 0 },
  );
  const m = new Matrix4().fromArray(matrix);
  const eye = new Vector3(...view.eye).applyMatrix4(m);
  const target = new Vector3(...view.target).applyMatrix4(m);
  return { position: [eye.x, eye.y, eye.z], target: [target.x, target.y, target.z], fov, shift: 0 };
}

/**
 * The whole flight: `approach` (orbit → outside the glass) for t < OUTSIDE, then
 * through the opening's centre to the entry pose. Leaving plays it backwards.
 */
export function throughPath(
  outside: Pose,
  approach: (t: number) => Pose,
  entry: Pose,
  matrix: number[],
): (t: number) => Pose {
  const m = new Matrix4().fromArray(matrix);
  const local = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(m);
  const a = new Vector3(...outside.position);
  // In the window's own space: the opening's centre, slightly low, then into the room.
  const curve = new CatmullRomCurve3(
    [a, local(0, -0.12, 0.45), local(0, -0.12, -0.25), new Vector3(...entry.position)],
    false,
    "centripetal",
  );
  const into = approachPath(outside, entry);
  return (t: number) => {
    if (t < OUTSIDE) return approach(t / OUTSIDE);
    const k = (t - OUTSIDE) / (1 - OUTSIDE);
    const p = curve.getPoint(Math.min(1, k));
    const aim = into(Math.min(1, k * 1.15));
    return { position: [p.x, p.y, p.z], target: aim.target, fov: aim.fov, shift: 0 };
  };
}
