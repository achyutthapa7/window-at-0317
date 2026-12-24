"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import type { HeroLightState } from "@/scene/materials/windowLight";
import { coolAt, RELEASE, releaseLight } from "@/scene/timelines/releaseSequence";

/**
 * Plays the release lighting (guide §9) when the current slot changes in a live
 * scene: only after a server-confirmed new cycle (the watcher refreshes `/` only
 * then), and never on first load. Readers elsewhere never see it, because the stage
 * only re-reads on `/`, so they are never pulled away.
 * CP19 (continued): the previous window cools gradually over the first 2.5 s
 * (`cooling`, dimming from its current light to archived) instead of at once.
 */
export type ReleaseLight = {
  light: HeroLightState;
  /** The previous current slot while it cools, else null. */
  cooling: string | null;
  /** 0 = still its current light, 1 = archived. */
  cool: number;
};

const SETTLED: ReleaseLight = { light: "current", cooling: null, cool: 1 };

export function useReleaseLight(slot: string | null, reduced: boolean): ReleaseLight {
  const first = useRef(slot);
  const [state, setState] = useState<ReleaseLight>(SETTLED);

  useEffect(() => {
    if (slot === first.current || slot === null) return;
    const previous = first.current;
    first.current = slot;
    const clock = { t: 0 };
    const at = (t: number): ReleaseLight => {
      const cool = coolAt(t, reduced);
      return { light: releaseLight(t, reduced), cooling: cool < 1 ? previous : null, cool };
    };
    const tween = gsap.to(clock, {
      t: RELEASE.end,
      duration: RELEASE.end,
      ease: "none",
      onStart: () => setState(at(0)),
      onUpdate: () => setState(at(clock.t)),
      onComplete: () => setState(SETTLED),
    });
    return () => {
      tween.kill();
    };
  }, [slot, reduced]);

  return state;
}
