import { Box3, Color, Mesh, MeshStandardMaterial, type Object3D, Vector3 } from "three";
import { damp } from "@/scene/camera/orbitMath";
import { kelvinToLinear } from "@/scene/materials/kelvin";

/**
 * Room node states (CP40–CP41), imperative three.js kept out of components. The room
 * GLB's node extras say how a node shows a state (art/scripts/kit/roomshell.py link):
 * - "on": the node glows (`on_color`, default warm) and gets the one practical light
 *   (`on_light` intensity), 07 §10: at most a key and a practical per room;
 * - "open": a part modelled and baked open rests at its `closed` offset otherwise;
 * - "shown" (CP43): a node with the `appears` extra is drawn only in that state (the
 *   key-shaped mark in the stairwell's dust, once 811's letter is read).
 */
export const WARM = new Color(...kelvinToLinear(2700));
const GLOW = 0.35;
const DEFAULT_LIGHT = 0.6;

export type Lit = { node: Object3D; intensity: number } | null;

/** Applies the "on" glow to every node and returns the one that lights the room. */
export function applyGlow(scene: Object3D, states: Readonly<Record<string, string>>): Lit {
  let lit: Lit = null;
  scene.traverse((o) => {
    if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return;
    const m = o.material;
    m.userData.offEmissive ??= m.emissive.getHex();
    m.userData.offIntensity ??= m.emissiveIntensity;
    if (states[o.name] === "on") {
      const color = o.userData.on_color;
      m.emissive.copy(typeof color === "string" ? new Color(color) : WARM);
      m.emissiveIntensity = GLOW;
      const light = o.userData.on_light;
      lit ??= { node: o, intensity: typeof light === "number" ? light : DEFAULT_LIGHT };
    } else {
      m.emissive.setHex(m.userData.offEmissive as number);
      m.emissiveIntensity = m.userData.offIntensity as number;
    }
  });
  return lit;
}

/** CP51: how much a hovered thing brightens (a faint warmth, never a marker). */
export const HOVER = 0.05;

/**
 * CP51 (docs/08 §6): the thing under the pointer brightens a little. Call after
 * applyGlow (which restores every node that is not "on"); a node that glows by itself
 * (a screen) or is "on" is left as it is.
 */
export function applyHover(
  scene: Object3D,
  hovered: string | null,
  states: Readonly<Record<string, string>>,
) {
  if (!hovered || states[hovered] === "on") return;
  scene.traverse((o) => {
    if (o.name !== hovered || !(o instanceof Mesh)) return;
    if (!(o.material instanceof MeshStandardMaterial)) return;
    if ((o.material.userData.offEmissive ?? 0) !== 0) return;
    o.material.emissive.copy(WARM);
    o.material.emissiveIntensity = HOVER;
  });
}

/** Shows the `appears` nodes whose state is "shown" and hides the rest. */
export function applyAppear(scene: Object3D, states: Readonly<Record<string, string>>) {
  scene.traverse((o) => {
    if (o.userData.appears === true) o.visible = states[o.name] === "shown";
  });
}

/** The node's own world bounds (not its children's: a lamp shade, not its stand). */
export function ownBounds(node: Object3D): Box3 {
  if (!(node instanceof Mesh)) return new Box3().setFromObject(node);
  node.updateWorldMatrix(true, false);
  if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
  const box = node.geometry.boundingBox;
  return box ? box.clone().applyMatrix4(node.matrixWorld) : new Box3().setFromObject(node);
}

/** A node that opens: its modelled (open) position and its rest offset. */
export type Mover = { node: Object3D; open: Vector3; closed: Vector3 };

const isVec3 = (v: unknown): v is [number, number, number] =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number");

export function moversIn(scene: Object3D): Mover[] {
  const list: Mover[] = [];
  scene.traverse((o) => {
    const offset: unknown = o.userData.closed;
    if (!isVec3(offset)) return;
    o.userData.openAt ??= o.position.clone();
    const open = o.userData.openAt as Vector3;
    list.push({ node: o, open, closed: open.clone().add(new Vector3(...offset)) });
  });
  return list;
}

/** Eases (or snaps, `still`) each mover towards its state's pose. */
export function stepMovers(
  movers: readonly Mover[],
  states: Readonly<Record<string, string>>,
  dt: number,
  still: boolean,
) {
  for (const { node, open, closed } of movers) {
    const goal = states[node.name] === "open" ? open : closed;
    const p = node.position;
    if (still || p.distanceToSquared(goal) < 1e-8) p.copy(goal);
    else p.set(damp(p.x, goal.x, 6, dt), damp(p.y, goal.y, 6, dt), damp(p.z, goal.z, 6, dt));
  }
}
