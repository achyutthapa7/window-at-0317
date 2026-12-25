"use client";

import { Canvas, useThree } from "@react-three/fiber";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { AgXToneMapping } from "three";
import { Building, type RoomWindow } from "./building/Building";
import { VisitDirector } from "./interiors/VisitDirector";
import type { HeroLightState } from "./materials/windowLight";
import { CameraRig } from "./camera/CameraRig";
import { SceneReady } from "./SceneReady";
import { PosterProbe } from "./debug/PosterProbe";
import { sequence } from "./interaction/sequence";
import { PerformanceGuard } from "./quality/PerformanceGuard";
import type { SlotFrame } from "./camera/pose";
import type { Shot } from "./camera/shots";
import { StatsProbe } from "./debug/StatsProbe";
import { Sky } from "./environment/Sky";
import { resolveStates, type SlotState } from "./building/slotStates";
import { Atmosphere } from "./environment/Atmosphere";
import { City } from "./environment/City";
import { Views } from "./environment/Views";
import { ALL_FEATURES, DEFAULT_TIER, type Features } from "./features";
import { DEFAULT_LOOK, type Look } from "./look";
import { Effects } from "./post/Effects";
import type { Tier } from "./tier";
import type { RoomId } from "@content/world/stage";
import { visit } from "./interaction/visit";

const visitRoomOf = () => visit.get().room ?? visit.get().wanted;

/** Exposure is renderer state, not React state: applied imperatively. */
function Exposure({ value }: { value: number }) {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    get().gl.toneMappingExposure = value;
  }, [get, value]);
  return null;
}

type Props = {
  look?: Look;
  /** Public story states (current, archived) over the ambient pattern. */
  slotStates?: Readonly<Record<string, SlotState>>;
  still?: boolean;
  /** /lab only: a fixed camera instead of the establishing shot. */
  shot?: Shot;
  /** Initial tier (from detectTier); the guard may step it down. */
  tier?: Tier;
  /** Runtime step-down guard (guide §6); off when the tier is pinned (lab). */
  guard?: boolean;
  onTierChange?: (tier: Tier) => void;
  /** CP11: the building has rendered (the poster may fade). */
  onReady?: () => void;
  onContextLost?: () => void;
  /** CP33: the guard's one FPS sample per page (the shell turns it into a beacon). */
  onFpsSample?: (fps: number, tier: Tier) => void;
  /** CP11: hold the poster's establishing shot until the poster has faded. */
  settled?: boolean;
  /** The `archive-wide` shot (CP20). */
  wide?: boolean;
  /** CP38: the bounded exterior orbit is available (the building route). */
  explore?: boolean;
  /** Poster capture only: render at this DPR regardless of the tier cap. */
  dpr?: number;
  /** Poster capture only: exposes the slot rectangles. */
  posterProbe?: boolean;
  /** Environment elements (CP07); all on by default, the tier gates post. */
  features?: Features;
  /** The current window's light state (CP08; CP09 drives it from the timeline). */
  heroLight?: HeroLightState;
  /** CP19: how far the previous (`cooling`) window has dimmed toward archived. */
  cool?: number;
  /** CP50: the spaces whose window or door can be entered from the building now. */
  entrances?: readonly RoomId[];
  /** /lab only: renderer counters and the luminance histogram. */
  probe?: boolean;
  onHistogram?: (bins: number[]) => void;
};

/**
 * The persistent WebGL root. Lighting is baked (CP05); the one dynamic light is the
 * current window's (CP08, guide §4).
 * The canvas is decorative; all meaning lives in the DOM (aria-hidden by the stage).
 */
const NO_OVERRIDES = {};
/** Measured in CP07 (D57): post at 2× DPR ran at ~45 FPS on an M1; 1.5× at ~82 FPS. */
const DPR_CAP: Record<Tier, number> = { high: 1.5, medium: 1.5, low: 1.25 };

export function SceneRoot({
  look = DEFAULT_LOOK,
  slotStates = NO_OVERRIDES,
  still,
  shot,
  tier: initialTier = DEFAULT_TIER,
  guard = false,
  onTierChange,
  onReady,
  onContextLost,
  onFpsSample,
  settled = true,
  wide = false,
  explore = false,
  dpr,
  posterProbe = false,
  features = ALL_FEATURES,
  heroLight = "current",
  cool = 1,
  entrances,
  probe = false,
  onHistogram,
}: Props) {
  const states = useMemo(() => resolveStates(slotStates), [slotStates]);
  // The guard's step-down applies to the tier it started from; a new initial tier
  // (prop change) starts over without a state-syncing effect.
  const [stepped, setStepped] = useState<{ from: Tier; to: Tier } | null>(null);
  const tier = stepped?.from === initialTier ? stepped.to : initialTier;
  const setTier = (to: Tier) => setStepped({ from: initialTier, to });
  useEffect(() => onTierChange?.(tier), [tier, onTierChange]);
  // While reading, the scene behind the scrim is static: render only on demand.
  const phase = useSyncExternalStore(
    sequence.subscribe,
    () => sequence.get().phase,
    () => "idle",
  );
  const [slot, setSlot] = useState<SlotFrame | null>(null);
  const [roomWindow, setRoomWindow] = useState<RoomWindow | null>(null);
  const visitRoom = useSyncExternalStore(visit.subscribe, visitRoomOf, visitRoomOf);
  const post: Tier = features.post ? tier : "low";
  return (
    <Canvas
      frameloop={phase === "reading" ? "demand" : "always"}
      dpr={dpr ?? [1, DPR_CAP[tier]]}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: AgXToneMapping }}
      camera={{ fov: 44, near: 0.5, far: 3000 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Sky clouds={features.clouds} still={still} />
      {features.fog ? <Atmosphere /> : null}
      <Suspense fallback={null}>
        <Building
          look={look}
          states={states}
          still={still}
          wet={features.wet}
          heroLight={heroLight}
          cool={cool}
          entrances={entrances}
          pointable={explore && phase === "idle"}
          onCurrentSlot={setSlot}
          onRoomWindow={setRoomWindow}
          low={tier === "low"}
          tier={tier}
        />
        {features.city ? <City /> : null}
        {features.city ? <Views /> : null}
        <SceneReady onReady={onReady} onContextLost={onContextLost} />
        {posterProbe ? <PosterProbe /> : null}
      </Suspense>
      <CameraRig
        slot={slot}
        still={still}
        override={shot}
        settled={settled}
        wide={wide}
        explore={explore && phase === "idle"}
        roomFrame={roomWindow?.frame ?? null}
        room={visitRoom}
        roomMatrix={roomWindow?.matrix ?? null}
      />
      {shot ? null : <VisitDirector roomWindow={roomWindow} still={Boolean(still)} />}
      <Exposure value={look.exposure} />
      {post !== "low" ? <Effects tier={post} exposure={look.exposure} /> : null}
      {guard ? (
        <PerformanceGuard tier={tier} onStepDown={setTier} onFpsSample={onFpsSample} />
      ) : null}
      {probe ? <StatsProbe onHistogram={onHistogram} render={post === "low"} /> : null}
    </Canvas>
  );
}
