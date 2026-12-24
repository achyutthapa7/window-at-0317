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
 * CP41: meshopt quantization (optimize.mjs) moves the mesh of a node that has children
 * (a drawer and its key tag, a lamp shade and its stand) into an unnamed child node,
 * so its scale cannot leak into the children. That child node has no name (GLTFLoader
 * then keeps the mesh's name and sets no `userData.name`) and no extras. Give it the
 * node's name and extras (lightmap group, glow), but not `closed`, which moves the
 * node (and so the mesh with it). Idempotent.
 */
const named = (o: Object3D) => typeof o.userData.name === "string";

export function adoptQuantizedMeshes(scene: Object3D) {
  scene.traverse((o) => {
    const p = o.parent;
    if (!(o instanceof Mesh) || named(o) || !p || !named(p) || p instanceof Mesh) return;
    const { closed: _closed, ...rest } = p.userData;
    o.userData = { ...rest, ...o.userData };
    o.name = p.name;
  });
}

/**
 * Prepares a loaded room GLB (CP39): baked lightmap on every tagged mesh (the mesh's
 * `lightmap` extra is the room's group, e.g. `room-602`), emissive screens as
 * exported, the glass and the window frame as simple unlit materials.
 */
export function setupRoom(scene: Object3D, group: string, lightmap: Lightmap) {
  applyLightmaps(scene, { [group]: lightmap });
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    // The hero window's glass, and any space's own panes (CP43: the stairwell's).
    if (/^(HERO|R[a-z0-9]+)_Glass/.test(o.name)) {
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
