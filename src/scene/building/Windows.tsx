"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { Object3D } from "three";
import { ASSETS } from "@/scene/assets";
import { applyStates, createWindows, setWindowTime } from "./windowInstances";
import { readSlots, takeFrameKit } from "./windowSlots";
import type { SlotState } from "./slotStates";
import { useKtx2 } from "./useKtx2";

type Props = {
  building: Object3D;
  states: Readonly<Record<string, SlotState>>;
  /** Reduced motion: freezes TV flicker and the expectant breathing. */
  still?: boolean;
};

/** Every window: interior-mapped glass (1 draw) + instanced frames (1 per variant). */
export function Windows({ building, states, still = false }: Props) {
  const [atlasTexture] = useKtx2([ASSETS.interiors.url]);
  const set = useMemo(
    () =>
      createWindows(
        readSlots(building),
        { ...ASSETS.interiors, texture: atlasTexture! },
        takeFrameKit(building),
      ),
    [building, atlasTexture],
  );
  useEffect(() => applyStates(set, states), [set, states]);
  useFrame(({ clock }) => setWindowTime(set, still ? 0 : clock.elapsedTime));
  return (
    <>
      <primitive object={set.glass} />
      <primitive object={set.doors} />
      {set.frames.map((f) => (
        <primitive key={f.name} object={f} />
      ))}
    </>
  );
}
