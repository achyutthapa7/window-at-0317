"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { ASSETS } from "@/scene/assets";
import { extendLoader } from "@/scene/loaders";

/** The optimized building GLB (node names per BUILDING_SPEC §5). */
export function Building() {
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF(ASSETS.building, false, false, extendLoader(gl));
  return <primitive object={scene} />;
}
