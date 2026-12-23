"use client";

import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import { createSkyMaterial, setSkyTime } from "./skyMaterial";

/** The sky dome: a large back-faced sphere that ignores fog and lights. */
export function Sky({ clouds = true, still = false }: { clouds?: boolean; still?: boolean }) {
  const [material] = useState(createSkyMaterial);
  useFrame(({ clock }) => setSkyTime(material, still ? 0 : clock.elapsedTime, clouds));
  return (
    <mesh position={[16, 0, -6]} renderOrder={-1} material={material}>
      <sphereGeometry args={[1500, 32, 16]} />
    </mesh>
  );
}
