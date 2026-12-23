import { Mesh, MeshStandardMaterial, type Object3D, type Texture } from "three";
import type { Look } from "@/scene/look";

/**
 * Imperative Three.js setup, kept out of React components: materials and textures are
 * mutable GPU-side objects, not React state.
 */
export type LitMaterial = { material: MeshStandardMaterial; base: number; emissive: boolean };
export type Lightmap = { texture: Texture; intensity: number };

/** Lightmaps use the second UV set (UV2 → TEXCOORD_1). */
export function prepareLightmap(texture: Texture): Texture {
  texture.channel = 1;
  return texture;
}

/** Applies lightmaps to tagged meshes (cloning shared materials) and lists the
 * materials whose intensity the look controls. */
export function applyLightmaps(
  scene: Object3D,
  lightmaps: Record<string, Lightmap>,
): LitMaterial[] {
  const list: LitMaterial[] = [];
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshStandardMaterial)) return;
    const group = object.userData.lightmap as string | undefined;
    const lm = group ? lightmaps[group] : undefined;
    if (lm) {
      // Clone once per mesh (shared materials span atlases); idempotent on re-run.
      const material = object.userData.lightmapped
        ? object.material
        : (object.material = object.material.clone());
      object.userData.lightmapped = true;
      material.lightMap = lm.texture;
      // three.js divides lightmap irradiance by π (Lambert); the bake does not.
      list.push({ material, base: lm.intensity * Math.PI, emissive: false });
    } else if (object.material.emissive.getHex() !== 0) {
      const material = object.material;
      // Remember the exported intensity once, so the look multiplier never compounds.
      material.userData.baseEmissive ??= material.emissiveIntensity;
      list.push({ material, base: material.userData.baseEmissive as number, emissive: true });
    }
  });
  return list;
}

export function applyLook(materials: LitMaterial[], look: Look) {
  for (const { material, base, emissive } of materials) {
    if (emissive) material.emissiveIntensity = base * look.emissive;
    else material.lightMapIntensity = base * look.lightmap;
  }
}
