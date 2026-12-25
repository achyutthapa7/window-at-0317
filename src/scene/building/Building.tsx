"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { isMomentRoom, ROOM_STAGES, type RoomId, type VisitRoom } from "@content/world/stage";
import { entrances as entranceStore } from "@/scene/interaction/entrances";
import { glimpse } from "@/scene/interaction/glimpse";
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
import { WindowEntrances } from "./WindowEntrances";
import { GlimpseDirector } from "./GlimpseDirector";
import { GlimpseSet } from "./GlimpseSet";
import { isWindowVisit } from "@/scene/interaction/flyThrough";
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
  /** CP50: the spaces whose window or door can be pointed at and entered now. */
  entrances?: readonly RoomId[];
  /** CP50: entrances respond only while the visitor explores the exterior. */
  pointable?: boolean;
};

const NO_ENTRANCES: readonly RoomId[] = [];
const litOf = () => entranceStore.lit();
const glimpsingOf = () => glimpse.active();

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
  entrances = NO_ENTRANCES,
  pointable = false,
}: Props) {
  const current = useMemo(
    () => Object.keys(states).find((id) => states[id] === "current") ?? null,
    [states],
  );
  const [heroReady, setHeroReady] = useState(false);
  // CP61: the slot whose set (GlimpseSet) is showing behind its glass.
  const [glimpseSlot, setGlimpseSlot] = useState<string | null>(null);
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
  // CP63 (D91): the moment room stands at whichever window is today's.
  const anchorOf = (room: VisitRoom) => (isMomentRoom(room) ? current : ROOM_STAGES[room].anchor);
  const roomAnchor = roomId ? anchorOf(roomId) : null;
  const roomWindow = useMemo<RoomWindow | null>(() => {
    if (!roomAnchor) return null;
    const id = roomAnchor;
    const frame = slotFrame(scene, id);
    const node = scene.getObjectByName(id);
    return frame && node ? { frame, matrix: node.matrixWorld.toArray() } : null;
  }, [scene, roomAnchor]);
  useLayoutEffect(() => onRoomWindow?.(roomWindow), [roomWindow, onRoomWindow]);
  const inside = v.phase === "inside";
  // CP50: the window of the room being entered or left shows the real room through
  // its opening (the pane and frame step aside); a pointed-at window warms.
  const through = v.room && v.phase !== "outside" && isWindowVisit(v.room) ? v.room : null;
  const lit = useSyncExternalStore(entranceStore.subscribe, litOf, litOf);
  const glimpsing = useSyncExternalStore(glimpse.subscribe, glimpsingOf, () => false);
  const shownStates = useMemo(() => {
    const anchor = lit && !through ? ROOM_STAGES[lit].anchor : null;
    return anchor?.startsWith("WIN_") ? { ...states, [anchor]: "pointed" as const } : states;
  }, [states, lit, through]);
  const hidden = useMemo(
    () => [
      ...(heroReady && current ? [current] : []),
      ...(through && roomAnchor ? [roomAnchor] : []),
      ...(glimpseSlot ? [glimpseSlot] : []),
    ],
    [heroReady, current, through, roomAnchor, glimpseSlot],
  );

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
          states={shownStates}
          still={still}
          hidden={hidden}
          life={tier !== "low"}
          cool={cool}
        />
        <WindowEntrances
          building={scene}
          rooms={entrances}
          states={states}
          active={pointable && !v.room && !glimpsing}
        />
        <GlimpseDirector building={scene} still={Boolean(still)} />
        <GlimpseSet building={scene} low={tier === "low"} onShown={setGlimpseSlot} />
        {current && !(through && isMomentRoom(through)) ? (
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
