"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ROOM_STAGES } from "@content/world/stage";
import { RoomHost } from "@/scene/interiors/RoomHost";
import type { Tier } from "@/scene/tier";
import { visit } from "@/scene/interaction/visit";
import { ASSETS } from "@/scene/assets";
import { extendLoader } from "@/scene/loaders";
import type { Look } from "@/scene/look";
import { applyLightmaps, applyLook } from "./lightmapMaterials";
import type { SlotState } from "./slotStates";
import { useLightmaps } from "./useLightmaps";
import { skyEnvironment, wetten } from "@/scene/environment/wetGround";
import { Windows } from "./Windows";
import type { SlotFrame } from "@/scene/camera/pose";

/** CP39: the visited room's window, for the camera (frame) and the room (matrix). */
export type RoomWindow = { frame: SlotFrame; matrix: number[] };
const visitOf = () => visit.get();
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
  /** CP39: publishes the wanted (or shown) room's window, or null. */
  onRoomWindow?: (w: RoomWindow | null) => void;
  /** CP45: the slow loops run on high and medium; rain on room glass on high only. */
  tier?: Tier;
  /** CP19: how far the previous (`cooling`) window has dimmed toward archived. */
  cool?: number;
};

export function Building({
  look,
  states,
  still,
  wet = true,
  heroLight = "current",
  onCurrentSlot,
  low = false,
  onRoomWindow,
  tier = low ? "low" : "high",
  cool = 1,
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

  // CP39: the room visit. The exterior hides while inside (07 §10: paused); the room
  // loads on demand at its window's locator and is freed when the visit ends.
  const v = useSyncExternalStore(visit.subscribe, visitOf, visitOf);
  const roomId = v.room ?? v.wanted;
  const roomWindow = useMemo<RoomWindow | null>(() => {
    if (!roomId) return null;
    const id = ROOM_STAGES[roomId].anchor;
    const frame = slotFrame(scene, id);
    const node = scene.getObjectByName(id);
    return frame && node ? { frame, matrix: node.matrixWorld.toArray() } : null;
  }, [scene, roomId]);
  useLayoutEffect(() => onRoomWindow?.(roomWindow), [roomWindow, onRoomWindow]);
  const inside = v.phase === "inside";

  return (
    <>
      {v.room && roomWindow ? (
        <Suspense fallback={null}>
          <RoomHost
            key={v.room}
            id={v.room}
            matrix={roomWindow.matrix}
            still={Boolean(still)}
            rain={tier === "high"}
            low={tier === "low"}
          />
        </Suspense>
      ) : null}
      <group visible={!inside}>
        <primitive object={scene} />
        <Windows
          building={scene}
          states={states}
          still={still}
          hidden={heroReady ? current : null}
          life={tier !== "low"}
          cool={cool}
        />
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
      </group>
    </>
  );
}
