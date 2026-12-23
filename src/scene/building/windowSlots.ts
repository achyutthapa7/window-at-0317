import { type Matrix4, Mesh, type Object3D, Vector3 } from "three";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import type { FrameVariant, SlotMeta } from "@/shared/slots/fromGltf";

/**
 * Window slots for the scene: metadata from the generated catalog, transforms from
 * the loaded GLB's locator nodes (never hard-coded positions, CLAUDE.md).
 */
export type SceneSlot = SlotMeta & {
  matrix: Matrix4;
  /** Loggia rooms also show through their balcony door (same room, not a slot). */
  door?: { matrix: Matrix4; offset: [number, number] };
};

export function readSlots(scene: Object3D): SceneSlot[] {
  scene.updateMatrixWorld(true);
  return BUILDING_SLOTS.map((meta) => {
    const node = scene.getObjectByName(meta.id);
    if (!node) throw new Error(`building GLB has no locator ${meta.id}`);
    const matrix = node.matrixWorld.clone();
    const doorNode = scene.getObjectByName(`DOOR_${meta.id}`);
    if (!doorNode) return { ...meta, matrix };
    // The door's centre in the window's own space: where its pane sits inside the room.
    const local = new Vector3()
      .setFromMatrixPosition(doorNode.matrixWorld)
      .applyMatrix4(matrix.clone().invert());
    return {
      ...meta,
      matrix,
      door: { matrix: doorNode.matrixWorld.clone(), offset: [local.x, local.y] },
    };
  });
}

/** Detaches the frame kit meshes (modelled at the origin) for instancing. */
export function takeFrameKit(scene: Object3D): Partial<Record<FrameVariant, Mesh>> {
  const kit = scene.getObjectByName("KIT");
  const out: Partial<Record<FrameVariant, Mesh>> = {};
  kit?.traverse((o) => {
    const variant = /^FRAME_(steel|upvc|wood)$/.exec(o.name)?.[1] as FrameVariant | undefined;
    if (variant && o instanceof Mesh) out[variant] = o;
  });
  kit?.removeFromParent();
  return out;
}

/** Deterministic per-slot room choice and seed (same hash family as the catalog). */
export function slotLook(id: string, roomCount: number) {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return { room: h % roomCount, seed: ((h >>> 8) % 1000) / 1000, curtain: ((h >>> 4) % 3) * 0.3 };
}

/** The slot's centre and outward normal (locator +Z) in world space, for the camera. */
export function slotFrame(
  scene: Object3D,
  id: string,
): { center: [number, number, number]; normal: [number, number, number] } | null {
  scene.updateMatrixWorld(true);
  const node = scene.getObjectByName(id);
  if (!node) return null;
  const c = new Vector3().setFromMatrixPosition(node.matrixWorld);
  const n = new Vector3(0, 0, 1).transformDirection(node.matrixWorld);
  return { center: [c.x, c.y, c.z], normal: [n.x, n.y, n.z] };
}
