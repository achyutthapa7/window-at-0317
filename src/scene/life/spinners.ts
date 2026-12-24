import { Group, type Object3D, Vector3 } from "three";

/**
 * Turning parts in a room (07 §7, CP45): a node with the `spin` extra (written by the
 * room kit) turns about `pivot` round `axis`, both in its parent's space, at `rate`
 * radians a second. With `step`, it moves in jumps (a clock's second hand ticks once
 * a second). Reduced motion leaves every part where the bake left it.
 */
export type Spin = {
  axis: [number, number, number];
  pivot: [number, number, number];
  rate: number;
  step?: number;
};
export type Spinner = { pivot: Group; axis: Vector3; rate: number; step: number };

const isVec3 = (v: unknown): v is [number, number, number] =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number");

export function readSpin(extra: unknown): Spin | null {
  if (typeof extra !== "object" || extra === null) return null;
  const { axis, pivot, rate, step } = extra as Record<string, unknown>;
  if (!isVec3(axis) || !isVec3(pivot) || typeof rate !== "number") return null;
  return { axis, pivot, rate, ...(typeof step === "number" && step > 0 ? { step } : {}) };
}

/** The angle at a time (radians): continuous, or in whole steps. */
export function spinAngle(spin: { rate: number; step?: number }, seconds: number): number {
  const t = spin.step ? Math.floor(seconds / spin.step) * spin.step : seconds;
  return (spin.rate * t) % (Math.PI * 2);
}

/**
 * Wraps each spinning node in a pivot group (once per loaded room), so it turns about
 * its pivot without touching its (possibly quantized) geometry.
 */
export function prepareSpinners(scene: Object3D): Spinner[] {
  const found: { node: Object3D; spin: Spin }[] = [];
  scene.traverse((o) => {
    const spin = readSpin(o.userData.spin);
    if (spin && !o.userData.spinWrapped) found.push({ node: o, spin });
  });
  const list: Spinner[] = [];
  for (const { node, spin } of found) {
    const parent = node.parent;
    if (!parent) continue;
    const pivot = new Group();
    pivot.name = `${node.name}_Pivot`;
    pivot.position.set(...spin.pivot);
    parent.add(pivot);
    node.position.sub(pivot.position);
    pivot.add(node);
    node.userData.spinWrapped = true;
    list.push({
      pivot,
      axis: new Vector3(...spin.axis).normalize(),
      rate: spin.rate,
      step: spin.step ?? 0,
    });
  }
  return list;
}

export function stepSpinners(list: readonly Spinner[], seconds: number) {
  for (const s of list) {
    s.pivot.quaternion.setFromAxisAngle(s.axis, spinAngle(s, seconds));
  }
}
