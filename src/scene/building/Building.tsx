"use client";

import { useGLTF } from "@react-three/drei";
import { ASSETS } from "@/scene/assets";

/** The building GLB as exported (node names per BUILDING_SPEC §5). */
export function Building() {
  const { scene } = useGLTF(ASSETS.building);
  return <primitive object={scene} />;
}

useGLTF.preload(ASSETS.building);
