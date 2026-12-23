"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useState } from "react";
import { AgXToneMapping } from "three";
import { Building } from "./building/Building";
import type { HeroLightState } from "./materials/windowLight";
import { CameraRig } from "./camera/CameraRig";
import type { SlotFrame } from "./camera/pose";
import type { Shot } from "./camera/shots";
import { StatsProbe } from "./debug/StatsProbe";
import { Sky } from "./environment/Sky";
import { resolveStates, type SlotState } from "./building/slotStates";
import { Atmosphere } from "./environment/Atmosphere";
import { City } from "./environment/City";
import { ALL_FEATURES, DEFAULT_TIER, type Features } from "./features";
import { DEFAULT_LOOK, type Look } from "./look";
import { Effects } from "./post/Effects";
import type { Tier } from "./tier";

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
  tier?: Tier;
  /** Environment elements (CP07); all on by default, the tier gates post. */
  features?: Features;
  /** The current window's light state (CP08; CP09 drives it from the timeline). */
  heroLight?: HeroLightState;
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
  tier = DEFAULT_TIER,
  features = ALL_FEATURES,
  heroLight = "current",
  probe = false,
  onHistogram,
}: Props) {
  const states = useMemo(() => resolveStates(slotStates), [slotStates]);
  const [slot, setSlot] = useState<SlotFrame | null>(null);
  const post: Tier = features.post ? tier : "low";
  return (
    <Canvas
      dpr={[1, DPR_CAP[tier]]}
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
          onCurrentSlot={setSlot}
        />
        {features.city ? <City /> : null}
      </Suspense>
      <CameraRig slot={slot} still={still} override={shot} />
      <Exposure value={look.exposure} />
      {post !== "low" ? <Effects tier={post} exposure={look.exposure} /> : null}
      {probe ? <StatsProbe onHistogram={onHistogram} render={post === "low"} /> : null}
    </Canvas>
  );
}
