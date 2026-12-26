"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Group } from "three";
import type { VisitRoom } from "@content/world/stage";
import { ASSETS } from "@/scene/assets";
import { prepareLightmap } from "@/scene/building/lightmapMaterials";
import { releaseKtx2, useKtx2 } from "@/scene/building/useKtx2";
import { visit } from "@/scene/interaction/visit";
import { extendLoader } from "@/scene/loaders";
import { adoptQuantizedMeshes, disposeRoom, keyLight, setupRoom } from "./roomSetup";
import { RainOnGlass } from "./RainOnGlass";
import { RoomInteraction } from "./RoomInteraction";
import { prepareCasements, setCasements } from "./casements";
import { casementOpen, isWindowVisit } from "@/scene/interaction/flyThrough";
import { freeAssetLater, keepAsset } from "./deferredFree";

type Props = {
  id: VisitRoom;
  /** The window locator's world matrix. */
  matrix: number[];
  /** Reduced motion: node states snap instead of easing. */
  still: boolean;
  /** CP45: rain on the window's glass (high tier, apartments only). */
  rain?: boolean;
  /** CP47: the low tier uses the half-resolution lightmap, where there is one. */
  low?: boolean;
};

const phaseOf = () => visit.get().phase;
const readyOf = () => visit.get().ready;

/**
 * One explorable room (07 §4, §10), loaded on demand when a visit starts and placed
 * at its window's locator, so the view out of the window is the real city. Shown only
 * while inside; freed on unmount (one room in memory at a time).
 */
export function RoomHost({ id, matrix, still, rain = false, low = false }: Props) {
  const gl = useThree((s) => s.gl);
  // The lightmap is chosen once per visit: a tier step-down while inside must not
  // swap (and so free) the loaded room; the next visit follows the new tier.
  const [asset] = useState(() => {
    const room = ASSETS.rooms[id]!;
    if (!low) return room;
    return {
      ...room,
      model: room.modelLow ?? room.model,
      lightmap: room.lightmapLow ?? room.lightmap,
    };
  });
  const { scene } = useGLTF(asset.model, false, false, extendLoader(gl));
  const [texture] = useKtx2([asset.lightmap.url]);
  const group = useRef<Group>(null);
  const phase = useSyncExternalStore(visit.subscribe, phaseOf, phaseOf);
  const ready = useSyncExternalStore(visit.subscribe, readyOf, readyOf);
  // CP50: an apartment shows through its own window while the camera flies in or out.
  const through = isWindowVisit(id);
  const shown = phase === "inside" || (through && ready && phase !== "outside");
  const casements = useMemo(() => prepareCasements(scene), [scene]);
  useFrame(() => {
    const v = visit.get();
    const flying = v.phase === "entering" || v.phase === "leaving";
    const t = v.phase === "leaving" ? 1 - visit.flight : visit.flight;
    // Closed inside the room (as baked), open while flying through.
    setCasements(casements, through && flying && !still ? casementOpen(t) : 0);
  });
  // Before any effect: the lightmap, glow and picking all go by node name.
  useMemo(() => adoptQuantizedMeshes(scene), [scene]);
  // CP59 (D89): the night through the window as a realtime key, so the CC0 models'
  // normal and roughness maps answer a light. High tier only (the low model has none).
  const key = useMemo(() => (low ? null : keyLight(scene)), [scene, low]);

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
    keepAsset(asset.model);
    visit.set({ ready: true });
    return () => {
      visit.set({ ready: false });
      // Deferred: a dev-mode remount keeps the room instead of reloading it forever.
      freeAssetLater(asset.model, () => {
        disposeRoom(scene);
        useGLTF.clear(asset.model);
        releaseKtx2(asset.lightmap.url);
      });
    };
  }, [scene, asset]);

  return (
    <group ref={group} matrixAutoUpdate={false} visible={shown}>
      <primitive object={scene} />
      <RoomInteraction scene={scene} still={still} />
      {key ? (
        <pointLight
          position={key.at}
          color={key.color}
          intensity={key.intensity}
          distance={7}
          decay={2}
        />
      ) : null}
      {rain && through ? <RainOnGlass scene={scene} still={still} /> : null}
    </group>
  );
}
