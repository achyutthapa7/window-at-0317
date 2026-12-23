"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { ASSETS } from "@/scene/assets";
import { extendLoader } from "@/scene/loaders";
import type { Look } from "@/scene/look";
import { applyLightmaps, applyLook } from "./lightmapMaterials";
import type { SlotState } from "./slotStates";
import { useLightmaps } from "./useLightmaps";
import { Windows } from "./Windows";

/**
 * The optimized building GLB (node names per BUILDING_SPEC §5) with its baked night
 * lightmaps. Meshes tagged `extras.lightmap` get a per-mesh material clone (some
 * materials are shared between the facade and context atlases).
 */
type Props = { look: Look; states: Readonly<Record<string, SlotState>>; still?: boolean };

export function Building({ look, states, still }: Props) {
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF(ASSETS.building, false, false, extendLoader(gl));
  const lightmaps = useLightmaps();

  const materials = useMemo(() => applyLightmaps(scene, lightmaps), [scene, lightmaps]);
  useLayoutEffect(() => applyLook(materials, look), [materials, look]);

  return (
    <>
      <primitive object={scene} />
      <Windows building={scene} states={states} still={still} />
    </>
  );
}
