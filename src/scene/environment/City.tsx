"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { ASSETS } from "@/scene/assets";
import { extendLoader } from "@/scene/loaders";

/** Distant city layers + the low neighbour (art/scripts/build_city.py): silhouettes
 * with sparse emissive windows, hazed by the scene fog. 4 draw calls. */
export function City() {
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF(ASSETS.city, false, false, extendLoader(gl));
  return <primitive object={scene} />;
}
