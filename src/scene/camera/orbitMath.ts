/**
 * The bounded exterior orbit (07 §2, D64): pure maths, no three.js, fully unit-tested.
 * Angles in degrees, distances in glTF world metres (facade A at z = 0 faces +Z,
 * the block spans x 0..32.4 and z 0..−13.6, roof parapet at 38.3 m).
 * Yaw 0 looks at facade A from the street (+Z); yaw 90 views facade B from +X.
 */
export type Vec3 = readonly [number, number, number];
export type Orbit = { yaw: number; pitch: number; radius: number };
export type Box = { min: Vec3; max: Vec3 };

export const ORBIT = {
  /** The building's centre line, a little below mid-height. */
  target: [16.2, 14, -6.8] as Vec3,
  pitchMin: 2,
  pitchMax: 55,
  radiusMin: 14,
  radiusMax: 90,
  minHeight: 1.2,
  /** Where the neighbour would pin the camera closer than this, pitch rises over it. */
  comfortRadius: 45,
} as const;

/** The block plus stair tower, loggias, fire escape and courtyard, padded by ~2.5 m. */
export const BUILDING_BOX: Box = { min: [-7, -1, -19], max: [35, 41, 4] };
/** The 5-storey neighbour (build_city.py) behind facade B, padded by 2.5 m. */
export const NEIGHBOUR_BOX: Box = { min: [29.9, -1, -38.1], max: [50.9, 19, -10.1] };

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Unit direction from the target towards the camera. */
export function direction(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(rad(pitch));
  return [Math.sin(rad(yaw)) * c, Math.sin(rad(pitch)), Math.cos(rad(yaw)) * c];
}

export function positionFor(o: Orbit, target: Vec3 = ORBIT.target): Vec3 {
  const d = direction(o.yaw, o.pitch);
  return [target[0] + d[0] * o.radius, target[1] + d[1] * o.radius, target[2] + d[2] * o.radius];
}

/** Slab test: the ray's [near, far] distances inside the box, or null if it misses. */
export function rayBox(origin: Vec3, dir: Vec3, box: Box): [number, number] | null {
  let near = -Infinity;
  let far = Infinity;
  for (let i = 0; i < 3; i++) {
    const o = origin[i]!;
    const d = dir[i]!;
    const lo = box.min[i]!;
    const hi = box.max[i]!;
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return null;
      continue;
    }
    const a = (lo - o) / d;
    const b = (hi - o) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return far >= Math.max(near, 0) ? [near, far] : null;
}

/** Valid radii along a direction: outside the building, in front of the neighbour. */
export function radiusRange(yaw: number, pitch: number): { min: number; max: number } {
  const d = direction(yaw, pitch);
  const exit = rayBox(ORBIT.target, d, BUILDING_BOX)?.[1] ?? 0;
  const hit = rayBox(ORBIT.target, d, NEIGHBOUR_BOX);
  const blocked = hit && hit[0] > 0 ? hit[0] : Infinity;
  // Height floor: target.y + r·sin(pitch) ≥ minHeight (only binds for negative pitch).
  const s = Math.sin(rad(pitch));
  const low = s < 0 ? (ORBIT.minHeight - ORBIT.target[1]) / s : Infinity;
  return {
    min: Math.max(ORBIT.radiusMin, exit + 0.01), // 1 cm clear of the boundary
    max: Math.min(ORBIT.radiusMax, blocked, low),
  };
}

/** The user's intent: only the global pitch and radius bounds (no obstacles). */
export function clampIntent(o: Orbit): Orbit {
  return {
    yaw: o.yaw,
    pitch: clamp(o.pitch, ORBIT.pitchMin, ORBIT.pitchMax),
    radius: clamp(o.radius, ORBIT.radiusMin, ORBIT.radiusMax),
  };
}

/**
 * Clamp an orbit to the world: pitch to 2–55°, radius into the valid range. Where the
 * neighbour (behind facade B) would pin the camera closer than the wanted distance
 * (the radius, at most `comfortRadius`), pitch rises until the camera clears it.
 */
export function clampOrbit(o: Orbit): Orbit {
  let pitch = clamp(o.pitch, ORBIT.pitchMin, ORBIT.pitchMax);
  let range = radiusRange(o.yaw, pitch);
  const want = Math.min(o.radius, ORBIT.comfortRadius);
  while (range.max < Math.max(range.min, want) && pitch < ORBIT.pitchMax) {
    pitch = Math.min(ORBIT.pitchMax, pitch + 1);
    range = radiusRange(o.yaw, pitch);
  }
  // Last resort (none found up to 55°): outside the building wins over the neighbour bound.
  const radius = range.max < range.min ? range.min : clamp(o.radius, range.min, range.max);
  return { yaw: o.yaw, pitch, radius };
}

/** The orbit that best matches a free camera position (entering orbit mode). */
export function orbitFrom(position: Vec3, target: Vec3 = ORBIT.target): Orbit {
  const dx = position[0] - target[0];
  const dy = position[1] - target[1];
  const dz = position[2] - target[2];
  const radius = Math.hypot(dx, dy, dz);
  const yaw = (Math.atan2(dx, dz) * 180) / Math.PI;
  const pitch = (Math.asin(radius > 0 ? dy / radius : 0) * 180) / Math.PI;
  return clampOrbit({ yaw, pitch, radius });
}

/** Frame-rate independent exponential damping towards a goal (λ per second). */
export function damp(current: number, goal: number, lambda: number, dt: number): number {
  return goal + (current - goal) * Math.exp(-lambda * dt);
}

export function dampOrbit(current: Orbit, goal: Orbit, dt: number, lambda = 8): Orbit {
  return {
    yaw: damp(current.yaw, goal.yaw, lambda, dt),
    pitch: damp(current.pitch, goal.pitch, lambda, dt),
    radius: damp(current.radius, goal.radius, lambda, dt),
  };
}

/**
 * Input → goal (the user's intent, obstacle-free; the rig shows `clampOrbit(goal)`, so
 * pitch settles back once the neighbour is passed). 0.25°/px drag; zoom is a factor.
 */
export function applyInput(
  goal: Orbit,
  input: { dYaw?: number; dPitch?: number; zoom?: number },
): Orbit {
  return clampIntent({
    yaw: goal.yaw + (input.dYaw ?? 0),
    pitch: goal.pitch + (input.dPitch ?? 0),
    radius: goal.radius * (input.zoom ?? 1),
  });
}

export const DRAG_DEG_PER_PX = 0.25;

/**
 * CP39: the orbit that faces a window head-on at ~30 m, level with it: the safe
 * start of a room's approach flight (the flight never crosses the building).
 */
export function aimFor(window: { center: Vec3; normal: Vec3 }, radius = 30): Orbit {
  const yaw = (Math.atan2(window.normal[0], window.normal[2]) * 180) / Math.PI;
  const dy = (window.center[1] - ORBIT.target[1]) / radius;
  const pitch = (Math.asin(clamp(dy, -1, 1)) * 180) / Math.PI;
  return clampOrbit({ yaw, pitch, radius });
}
