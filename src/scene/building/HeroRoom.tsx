"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { ASSETS } from "@/scene/assets";
import { extendLoader } from "@/scene/loaders";
import type { FrameVariant } from "@/shared/slots/fromGltf";
import { type HeroRig, setupHero } from "./heroSetup";
import { prepareLightmap } from "./lightmapMaterials";
import { useKtx2 } from "./useKtx2";

type Props = { frame: FrameVariant; onRig: (rig: HeroRig | null) => void };

/**
 * The hero room + window rig (art/scripts/hero_room.py), in window-local space. It is
 * loaded on its own Suspense boundary after the building, so first paint never waits
 * for it (guide §6: the hero room loads after the scene is interactive).
 */
export function HeroRoom({ frame, onRig }: Props) {
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF(ASSETS.hero, false, false, extendLoader(gl));
  const [texture] = useKtx2([ASSETS.heroLightmap.url]);
  const rig = useMemo(
    () =>
      setupHero(
        scene,
        { texture: prepareLightmap(texture!), intensity: ASSETS.heroLightmap.intensity },
        frame,
      ),
    [scene, texture, frame],
  );
  useEffect(() => {
    onRig(rig);
    return () => onRig(null);
  }, [rig, onRig]);
  return <primitive object={scene} />;
}
