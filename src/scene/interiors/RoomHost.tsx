"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { Group } from "three";
import { ROOM_STAGES, type RoomId } from "@content/world/stage";
import { ASSETS } from "@/scene/assets";
import { prepareLightmap } from "@/scene/building/lightmapMaterials";
import { releaseKtx2, useKtx2 } from "@/scene/building/useKtx2";
import { visit } from "@/scene/interaction/visit";
import { extendLoader } from "@/scene/loaders";
import { adoptQuantizedMeshes, disposeRoom, setupRoom } from "./roomSetup";
import { RainOnGlass } from "./RainOnGlass";
import { RoomInteraction } from "./RoomInteraction";

type Props = {
  id: RoomId;
  /** The window locator's world matrix. */
  matrix: number[];
  /** Reduced motion: node states snap instead of easing. */
  still: boolean;
  /** CP45: rain on the window's glass (high tier, apartments only). */
  rain?: boolean;
};

const phaseOf = () => visit.get().phase;

/**
 * One explorable room (07 §4, §10), loaded on demand when a visit starts and placed
 * at its window's locator, so the view out of the window is the real city. Shown only
 * while inside; freed on unmount (one room in memory at a time).
 */
export function RoomHost({ id, matrix, still, rain = false }: Props) {
  const gl = useThree((s) => s.gl);
  const asset = ASSETS.rooms[id]!;
  const { scene } = useGLTF(asset.model, false, false, extendLoader(gl));
  const [texture] = useKtx2([asset.lightmap.url]);
  const group = useRef<Group>(null);
  const phase = useSyncExternalStore(visit.subscribe, phaseOf, phaseOf);
  // Before any effect: the lightmap, glow and picking all go by node name.
  useMemo(() => adoptQuantizedMeshes(scene), [scene]);

  useLayoutEffect(() => {
    setupRoom(scene, `room-${id}`, {
      texture: prepareLightmap(texture!),
      intensity: asset.lightmap.intensity,
    });
  }, [scene, texture, id, asset]);
  useLayoutEffect(() => {
    const g = group.current;
    if (!g) return;
    g.matrix.fromArray(matrix);
    g.matrixWorldNeedsUpdate = true;
  }, [matrix]);
  useEffect(() => {
    visit.set({ ready: true });
    return () => {
      visit.set({ ready: false });
      disposeRoom(scene);
      useGLTF.clear(asset.model);
      releaseKtx2(asset.lightmap.url);
    };
  }, [scene, asset]);

  return (
    <group ref={group} matrixAutoUpdate={false} visible={phase === "inside"}>
      <primitive object={scene} />
      <RoomInteraction scene={scene} still={still} />
      {rain && ROOM_STAGES[id].anchor.startsWith("WIN_") ? (
        <RainOnGlass scene={scene} still={still} />
      ) : null}
    </group>
  );
}
