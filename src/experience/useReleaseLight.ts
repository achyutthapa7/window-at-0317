"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import type { HeroLightState } from "@/scene/materials/windowLight";
import { RELEASE, releaseLight } from "@/scene/timelines/releaseSequence";

/**
 * Plays the release lighting (guide §9) when the current slot changes in a live
 * scene: only after a server-confirmed new cycle (the watcher refreshes `/` only
 * then), and never on first load. Readers elsewhere never see it, because the stage
 * only re-reads on `/`, so they are never pulled away.
 */
export function useReleaseLight(slot: string | null, reduced: boolean): HeroLightState {
  const first = useRef(slot);
  const [light, setLight] = useState<HeroLightState>("current");

  useEffect(() => {
    if (slot === first.current || slot === null) return;
    first.current = slot;
    const clock = { t: 0 };
    const tween = gsap.to(clock, {
      t: RELEASE.end,
      duration: RELEASE.end,
      ease: "none",
      onUpdate: () => setLight(releaseLight(clock.t, reduced)),
      onComplete: () => setLight("current"),
    });
    return () => {
      tween.kill();
    };
  }, [slot, reduced]);

  return light;
}
