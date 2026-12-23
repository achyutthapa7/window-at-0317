"use client";

import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useLayoutEffect, useState } from "react";
import type { Tier } from "@/scene/tier";
import { ExposureEffect } from "./ExposureEffect";

/**
 * Tier-gated post (guide §6): high = threshold bloom on emissives only + vignette +
 * grain; medium = vignette only; low = none (the renderer's own tone mapping is used).
 * Bloom is faint and thresholded above 1.0 (HDR), so it never washes the facade detail
 * around lit windows (guide §15 item 3).
 */
export function Effects({ tier, exposure }: { tier: Exclude<Tier, "low">; exposure: number }) {
  const [exposureEffect] = useState(() => new ExposureEffect(exposure));
  useLayoutEffect(() => setExposure(exposureEffect, exposure), [exposureEffect, exposure]);
  if (tier === "medium") {
    return (
      <EffectComposer multisampling={0}>
        <primitive object={exposureEffect} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette offset={0.32} darkness={0.55} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        levels={4}
        resolutionScale={0.5}
        luminanceThreshold={1.0}
        luminanceSmoothing={0.15}
        intensity={0.35}
      />
      <primitive object={exposureEffect} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Vignette offset={0.32} darkness={0.55} />
      <Noise premultiply opacity={0.35} />
    </EffectComposer>
  );
}

function setExposure(effect: ExposureEffect, value: number) {
  effect.exposure = value;
}
