import { Mesh, MeshBasicMaterial, type Object3D } from "three";
import { applyLightmaps, type Lightmap } from "@/scene/building/lightmapMaterials";

/** Room glass seen from inside: a faint tint, the night beyond still readable. */
const GLASS = new MeshBasicMaterial({
  color: 0x9fb0c0,
  transparent: true,
  opacity: 0.08,
  depthWrite: false,
});
const FRAME = new MeshBasicMaterial({ color: 0x0b0e0d });

/**
 * Prepares a loaded room GLB (CP39): baked lightmap on every tagged mesh (the mesh's
 * `lightmap` extra is the room's group, e.g. `room-602`), emissive screens as
 * exported, the window's glass and frame as simple unlit materials.
 */
export function setupRoom(scene: Object3D, group: string, lightmap: Lightmap) {
  applyLightmaps(scene, { [group]: lightmap });
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if (/^HERO_Glass/.test(o.name)) {
      o.material = GLASS;
      o.renderOrder = 2;
    } else if (/^HERO_(Frame|Leaf)/.test(o.name)) o.material = FRAME;
  });
}

/** Frees a room's geometry and its own materials (one room in memory, 07 §10). */
export function disposeRoom(scene: Object3D) {
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of materials) if (m !== GLASS && m !== FRAME) m.dispose();
  });
}
