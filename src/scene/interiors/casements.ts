import { Box3, Group, Mesh, type Object3D } from "three";

/**
 * CP50 (brief §2): a room's own window opens as the camera flies through it. The
 * room GLB carries the hero window rig (`HERO_LeafL/R` and their `HERO_GlassL/R`,
 * roomshell.py); each casement and its glass are wrapped in a pivot group on their
 * hinge (the outer edge of the leaf, from its bounds in the parent's space), once per
 * loaded room. Casements open outward (spec §4.3): the left leaf turns by −θ, the
 * right by +θ, about the vertical.
 */
export type Casements = { left: Group | null; right: Group | null };

/** Fully open, in radians (not quite flat against the facade). */
export const OPEN_ANGLE = (82 * Math.PI) / 180;

function boundsIn(node: Object3D): Box3 | null {
  const box = new Box3();
  let any = false;
  node.updateMatrix();
  node.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox!.clone();
    // From the mesh up to (and including) `node`: the parent's space.
    let m = o.matrix.clone();
    for (let p = o.parent; p && p !== node.parent; p = p.parent) m = p.matrix.clone().multiply(m);
    if (o === node) m = node.matrix.clone();
    box.union(b.applyMatrix4(m));
    any = true;
  });
  return any ? box : null;
}

function wrap(scene: Object3D, side: "L" | "R"): Group | null {
  const leaf = scene.getObjectByName(`HERO_Leaf${side}`);
  const parent = leaf?.parent;
  if (!leaf || !parent) return null;
  if (leaf.userData.casement) return leaf.parent as Group;
  const box = boundsIn(leaf);
  if (!box) return null;
  const pivot = new Group();
  pivot.name = `HERO_Casement${side}`;
  pivot.position.set(side === "L" ? box.min.x : box.max.x, 0, (box.min.z + box.max.z) / 2);
  parent.add(pivot);
  for (const name of [`HERO_Leaf${side}`, `HERO_Glass${side}`]) {
    const part = scene.getObjectByName(name);
    if (!part || part.parent !== parent) continue;
    part.position.sub(pivot.position);
    pivot.add(part);
    part.userData.casement = true;
  }
  return pivot;
}

export function prepareCasements(scene: Object3D): Casements {
  return { left: wrap(scene, "L"), right: wrap(scene, "R") };
}

/** `open` from 0 (closed, as baked) to 1. */
export function setCasements(c: Casements, open: number) {
  if (c.left) c.left.rotation.y = -open * OPEN_ANGLE;
  if (c.right) c.right.rotation.y = open * OPEN_ANGLE;
}
