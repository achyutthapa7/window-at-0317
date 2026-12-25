import { gsap } from "gsap";
import { GLIMPSE_SLOTS } from "@content/world/windows";
import { aimFor } from "@/scene/camera/orbitMath";
import type { SlotFrame } from "@/scene/camera/pose";
import { explore } from "@/scene/interaction/explore";
import { glimpse } from "@/scene/interaction/glimpse";

/** Seconds: up to the glass, and back to the orbit pose that faces the window. */
export const GLIMPSE = { to: 2.0, back: 1.6 } as const;

/**
 * Runs glimpses (CP58, tier B): the orbit turns to face the window (as for a room),
 * the camera flies the room's approach path to the glass and holds there; closing
 * plays the flight backwards and leaves the orbit where it was, facing that window.
 * Reduced motion: no flight at all; the words show and the camera stays.
 */
export function createGlimpseDirector(
  reduced: boolean,
  frameOf: (slot: string) => SlotFrame | null,
) {
  const detach = glimpse.attach();
  let tween: gsap.core.Tween | null = null;
  let busy = false;

  const flyTo = (target: 0 | 1, duration: number, done: () => void) => {
    tween?.kill();
    glimpse.flying = true;
    tween = gsap.to(glimpse, { flight: target, duration, ease: "power2.inOut", onComplete: done });
  };

  function go(): void {
    const { id } = glimpse.get();
    const f = id ? frameOf(GLIMPSE_SLOTS[id]) : null;
    if (!f || reduced) return glimpse.set({ phase: "there" });
    busy = true;
    glimpse.frame = f;
    glimpse.flight = 0;
    explore.aim({
      orbit: aimFor(f),
      done: () =>
        flyTo(1, GLIMPSE.to, () => {
          busy = false;
          // Closed on the way in: turn straight back.
          if (glimpse.get().phase === "back") back();
          else glimpse.set({ phase: "there" });
        }),
    });
  }

  function back(): void {
    const end = () => {
      busy = false;
      glimpse.flying = false;
      glimpse.frame = null;
      glimpse.set({ id: null, phase: "closed" });
    };
    if (!glimpse.flying) return end();
    busy = true;
    flyTo(0, GLIMPSE.back, end);
  }

  function step() {
    if (busy) return;
    const { phase } = glimpse.get();
    if (phase === "going") go();
    else if (phase === "back") back();
  }

  const off = glimpse.subscribe(step);
  step();
  return {
    dispose() {
      off();
      tween?.kill();
      detach();
    },
  };
}
