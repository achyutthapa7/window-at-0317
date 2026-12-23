import {
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  type ShaderMaterial,
} from "three";
import { kelvinToLinear } from "@/scene/materials/kelvin";
import { createCurtainMaterial, createHeroGlass } from "@/scene/materials/heroMaterials";
import type { HeroChannels } from "@/scene/materials/windowLight";
import type { FrameVariant } from "@/shared/slots/fromGltf";
import { applyLightmaps, type Lightmap, type LitMaterial } from "./lightmapMaterials";

/** Spec §6 frame albedo per variant (the hero rig takes the slot's frame look). */
const FRAME_COLOR: Record<FrameVariant, string> = {
  steel: "#2E3A36",
  upvc: "#D9D6CF",
  wood: "#6B4A31",
};

export type HeroRig = {
  room: LitMaterial[];
  lampShade: MeshStandardMaterial | null;
  lampBase: number;
  curtains: { mesh: Mesh; material: MeshBasicMaterial }[];
  pivots: { left: Object3D | null; right: Object3D | null };
  frame: MeshBasicMaterial;
};

/** Imperative one-time setup of the loaded hero GLB (materials are GPU-side objects). */
export function setupHero(hero: Object3D, lightmap: Lightmap, frame: FrameVariant): HeroRig {
  const room = applyLightmaps(hero, { hero: lightmap }).filter((m) => !m.emissive);
  const glass: ShaderMaterial = createHeroGlass();
  const frameMaterial = new MeshBasicMaterial({
    color: new Color(FRAME_COLOR[frame]).multiplyScalar(0.18),
  });
  const curtains: HeroRig["curtains"] = [];
  let lampShade: MeshStandardMaterial | null = null;
  hero.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if (/^HERO_Glass/.test(o.name)) o.material = glass;
    else if (/^HERO_(Frame|Leaf)/.test(o.name)) o.material = frameMaterial;
    else if (/^HERO_Curtain/.test(o.name)) {
      const material = createCurtainMaterial();
      o.material = material;
      o.renderOrder = 2;
      curtains.push({ mesh: o, material });
    } else if (o.name === "HERO_LampShade" && o.material instanceof MeshStandardMaterial)
      lampShade = o.material;
  });
  const shade = lampShade as MeshStandardMaterial | null;
  return {
    room,
    lampShade: shade,
    lampBase: shade?.emissiveIntensity ?? 1,
    curtains,
    pivots: {
      left: hero.getObjectByName("HERO_PivotL") ?? null,
      right: hero.getObjectByName("HERO_PivotR") ?? null,
    },
    frame: frameMaterial,
  };
}

const WARM = kelvinToLinear(2700);
/** Hero room baked light vs. the atlas rooms: matched by eye at the window shot (CP08). */
const ROOM_GAIN = 0.45;

/** Applies one frame of the light/opening channels to the rig. */
export function applyChannels(rig: HeroRig, c: HeroChannels) {
  for (const { material, base } of rig.room) material.lightMapIntensity = base * c.room * ROOM_GAIN;
  if (rig.lampShade) rig.lampShade.emissiveIntensity = rig.lampBase * c.lamp;
  const sheer = 0.02 + 0.22 * Math.min(1.2, c.room);
  for (const { mesh, material } of rig.curtains) {
    material.color.setRGB(WARM[0] * sheer, WARM[1] * sheer, WARM[2] * sheer);
    if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = c.curtain;
  }
  // Casements open outward, toward the camera (spec §4.3): left leaf about its hinge.
  if (rig.pivots.left) rig.pivots.left.rotation.y = (-c.leaf * Math.PI) / 180;
  if (rig.pivots.right) rig.pivots.right.rotation.y = (c.leaf * 0.15 * Math.PI) / 180;
}
