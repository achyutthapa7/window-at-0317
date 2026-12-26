"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { type Group, Mesh, type Object3D } from "three";
import { GLIMPSE_SLOTS, type GlimpseId } from "@content/world/windows";
import { ASSETS } from "@/scene/assets";
import { prepareLightmap } from "@/scene/building/lightmapMaterials";
import { useKtx2 } from "@/scene/building/useKtx2";
import { mistFor, showSet } from "@/scene/building/glimpseScene";
import { glimpse } from "@/scene/interaction/glimpse";
import { adoptQuantizedMeshes, disposeRoom, setupRoom } from "@/scene/interiors/roomSetup";
import { extendLoader } from "@/scene/loaders";
import { freeAssetLater, keepAsset } from "@/scene/interiors/deferredFree";

const idOf = () => glimpse.get().id;
const openOf = () => glimpse.active();

type Props = {
  building: Object3D;
  low: boolean;
  /** The slot whose facade window must step aside while its set shows (or null). */
  onShown: (slot: string | null) => void;
};

/**
 * CP61 (D88's gap): the small dressed room behind a glimpse window's glass, loaded when
 * a glimpse opens and freed when it closes, placed at that window's locator like a
 * room (RoomHost). The window's own interior-mapped pane steps aside while it shows.
 */
export function GlimpseSet({ building, low, onShown }: Props) {
  const id = useSyncExternalStore(glimpse.subscribe, idOf, () => null);
  const open = useSyncExternalStore(glimpse.subscribe, openOf, () => false);
  if (!open || !id || !ASSETS.glimpses.sets[id]) return null;
  return (
    <Suspense fallback={null}>
      <GlimpseRoom key={id} id={id} building={building} low={low} onShown={onShown} />
    </Suspense>
  );
}

function GlimpseRoom({ id, building, low, onShown }: Props & { id: GlimpseId }) {
  const gl = useThree((s) => s.gl);
  const set = ASSETS.glimpses.sets[id]!;
  const model = low ? set.modelLow : set.model;
  const lightmap = low ? ASSETS.glimpses.lightmapLow : ASSETS.glimpses.lightmap;
  const { scene } = useGLTF(model, false, false, extendLoader(gl));
  const [texture] = useKtx2([lightmap.url]);
  const group = useRef<Group>(null);
  const slot = GLIMPSE_SLOTS[id];
  useMemo(() => adoptQuantizedMeshes(scene), [scene]);
  useLayoutEffect(() => {
    setupRoom(scene, "room-glimpses", {
      texture: prepareLightmap(texture!),
      intensity: lightmap.intensity,
    });
    scene.traverse((o) => {
      const mist = o instanceof Mesh ? mistFor(o.name) : undefined;
      if (o instanceof Mesh && mist) {
        o.material = mist;
        o.renderOrder = 2;
      }
    });
    showSet(scene, id);
  }, [scene, texture, lightmap, id]);
  useLayoutEffect(() => {
    const node = building.getObjectByName(slot);
    const g = group.current;
    if (!node || !g) return;
    node.updateWorldMatrix(true, false);
    g.matrix.copy(node.matrixWorld);
    g.matrixWorldNeedsUpdate = true;
  }, [building, slot]);
  useEffect(() => {
    keepAsset(model);
    onShown(slot);
    return () => {
      onShown(null);
      // Frees the set's GPU memory (deferred, so a dev-mode remount keeps it); the
      // shared mist materials are simply re-uploaded if another glimpse shows them.
      // The shared lightmap stays cached for the next glimpse.
      freeAssetLater(model, () => {
        disposeRoom(scene);
        useGLTF.clear(model);
      });
    };
  }, [scene, slot, onShown, model, lightmap]);
  return (
    <group ref={group} matrixAutoUpdate={false}>
      <primitive object={scene} />
    </group>
  );
}
