"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useState } from "react";
import { ASSETS } from "@/scene/assets";
import { extendLoader } from "@/scene/loaders";
import type { Look } from "@/scene/look";
import { applyLightmaps, applyLook } from "./lightmapMaterials";
import type { SlotState } from "./slotStates";
import { useLightmaps } from "./useLightmaps";
import { skyEnvironment, wetten } from "@/scene/environment/wetGround";
import { Windows } from "./Windows";
import type { SlotFrame } from "@/scene/camera/pose";
import { slotFrame } from "./windowSlots";
import { HeroWindow } from "./HeroWindow";
import type { HeroLightState } from "@/scene/materials/windowLight";

/**
 * The optimized building GLB (node names per BUILDING_SPEC §5) with its baked night
 * lightmaps. Meshes tagged `extras.lightmap` get a per-mesh material clone (some
 * materials are shared between the facade and context atlases).
 */
type Props = {
  look: Look;
  states: Readonly<Record<string, SlotState>>;
  still?: boolean;
  /** Damp asphalt (CP07); applied once at mount. */
  wet?: boolean;
  /** The hero window's light state (CP08); the current slot comes from `states`. */
  heroLight?: HeroLightState;
  /** Publishes the current slot's placement for the camera rig (CP09). */
  onCurrentSlot?: (slot: SlotFrame | null) => void;
  /** Low tier (CP10): the light GLB variant and half-resolution lightmaps. */
  low?: boolean;
};

export function Building({
  look,
  states,
  still,
  wet = true,
  heroLight = "current",
  onCurrentSlot,
  low = false,
}: Props) {
  const current = useMemo(
    () => Object.keys(states).find((id) => states[id] === "current") ?? null,
    [states],
  );
  const [heroReady, setHeroReady] = useState(false);
  const gl = useThree((s) => s.gl);
  const { scene } = useGLTF(
    low ? ASSETS.buildingLow : ASSETS.building,
    false,
    false,
    extendLoader(gl),
  );
  const lightmaps = useLightmaps(low);

  const materials = useMemo(() => applyLightmaps(scene, lightmaps), [scene, lightmaps]);
  useLayoutEffect(() => {
    if (wet) wetten(scene, skyEnvironment(gl));
  }, [scene, gl, wet]);
  useLayoutEffect(() => applyLook(materials, look), [materials, look]);
  useLayoutEffect(
    () => onCurrentSlot?.(current ? slotFrame(scene, current) : null),
    [scene, current, onCurrentSlot],
  );

  return (
    <>
      <primitive object={scene} />
      <Windows building={scene} states={states} still={still} hidden={heroReady ? current : null} />
      {current ? (
        <HeroWindow
          key={current}
          building={scene}
          slotId={current}
          light={heroLight}
          still={still}
          onReady={setHeroReady}
        />
      ) : null}
    </>
  );
}
