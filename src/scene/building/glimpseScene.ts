import { MeshBasicMaterial, type Object3D } from "three";
import type { GlimpseId } from "@content/world/windows";

/** The pencil window's mist (CP61): translucent panels on the glass, never baked. */
const MIST: Record<string, MeshBasicMaterial> = {
  GlassMistClear: new MeshBasicMaterial({
    color: 0x9aa4aa,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  }),
  GlassMistLine: new MeshBasicMaterial({
    color: 0xaab4ba,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  }),
  GlassMist: new MeshBasicMaterial({
    color: 0xd0d6da,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  }),
};
export const mistFor = (name: string) => {
  const key = Object.keys(MIST).find((k) => name.endsWith(k));
  return key ? MIST[key] : undefined;
};

/** Shows one glimpse set, its empty moved to the window's origin (art: roomglimpses.py). */
export function showSet(scene: Object3D, id: GlimpseId) {
  scene.traverse((o) => {
    if (!o.name.startsWith("GLIMPSE_")) return;
    const on = o.name === `GLIMPSE_${id}`;
    o.visible = on;
    if (on) o.position.set(0, 0, 0);
  });
}
