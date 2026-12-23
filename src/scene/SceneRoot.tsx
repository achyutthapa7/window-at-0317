"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect } from "react";
import { AgXToneMapping } from "three";
import { Building } from "./building/Building";
import { ShotCamera } from "./camera/ShotCamera";
import { StatsProbe } from "./debug/StatsProbe";
import { Sky } from "./environment/Sky";
import { DEFAULT_LOOK, type Look } from "./look";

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
  /** /lab only: renderer counters and the luminance histogram. */
  probe?: boolean;
  onHistogram?: (bins: number[]) => void;
};

/**
 * The persistent WebGL root. Lighting is baked (CP05): no runtime lights at all.
 * The canvas is decorative; all meaning lives in the DOM (aria-hidden by the stage).
 */
export function SceneRoot({ look = DEFAULT_LOOK, probe = false, onHistogram }: Props) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: AgXToneMapping }}
      camera={{ fov: 44, near: 0.5, far: 1000 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Sky />
      <Suspense fallback={null}>
        <Building look={look} />
      </Suspense>
      <ShotCamera />
      <Exposure value={look.exposure} />
      {probe ? <StatsProbe onHistogram={onHistogram} /> : null}
    </Canvas>
  );
}
