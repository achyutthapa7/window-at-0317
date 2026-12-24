import { gsap } from "gsap";
import { aimFor } from "@/scene/camera/orbitMath";
import type { SlotFrame } from "@/scene/camera/pose";
import { explore } from "@/scene/interaction/explore";
import { visit } from "@/scene/interaction/visit";

/** Seconds (07 §2): the approach flight, the exit flight and the fades. */
export const VISIT = { approach: 2.0, exit: 1.8, fade: 0.4, reducedFade: 0.2 } as const;

/**
 * Enter and exit transitions for a room (07 §2, CP39), driven by the URL's wish in
 * `visit`. Enter: the orbit swings to face the room's window (orbit space, around the
 * building), a short flight to the glass, fade to black, swap to the room once loaded,
 * fade in. Exit: the reverse, ending at the orbit pose that faces the window.
 * CP43: from one space straight to another (the stairwell's floor picker, "to the
 * stairs"): fade to black, swap the room in memory, fade in once it has loaded; the
 * exterior is never shown. Reduced motion: fades only (≤ 250 ms), no flights.
 */
export function createVisitDirector(reduced: boolean, frame: () => SlotFrame | null) {
  const fade = reduced ? VISIT.reducedFade : VISIT.fade;
  let busy = false;
  let tl: gsap.core.Timeline | null = null;
  const timeline = () => {
    tl?.kill();
    tl = gsap.timeline({
      onComplete: () => {
        busy = false;
        step();
      },
    });
    return tl;
  };

  // Hold the fade until the room has loaded, then reveal it.
  const reveal = () => {
    const show = () => {
      visit.flying = false;
      visit.set({ phase: "inside", dark: false });
    };
    if (visit.get().ready) return show();
    const off = visit.subscribe(() => {
      if (!visit.get().ready) return;
      off();
      show();
    });
  };

  function enter() {
    const { wanted } = visit.get();
    const f = frame();
    if (!wanted || !f) return; // the building publishes the frame once loaded
    busy = true;
    visit.set({ room: wanted, phase: "entering", standpoint: 0, ready: false });
    const fly = () => {
      const t = timeline();
      if (!reduced) {
        visit.flight = 0;
        visit.flying = true;
        t.to(visit, { flight: 1, duration: VISIT.approach, ease: "power2.inOut" });
      }
      t.call(() => visit.set({ dark: true }));
      t.to({}, { duration: fade });
      t.call(reveal);
      t.to({}, { duration: fade });
    };
    if (reduced) fly();
    else explore.aim({ orbit: aimFor(f), done: fly });
  }

  function leave() {
    busy = true;
    const t = timeline();
    t.call(() => visit.set({ dark: true }));
    t.to({}, { duration: fade });
    if (reduced) {
      t.call(() => visit.set({ phase: "outside", room: null, ready: false, dark: false }));
      return;
    }
    t.call(() => {
      visit.flight = 0;
      visit.flying = true;
      visit.set({ phase: "leaving", dark: false });
    });
    t.to(visit, { flight: 1, duration: VISIT.exit, ease: "power2.inOut" });
    t.call(() => {
      visit.flying = false;
      visit.set({ phase: "outside", room: null, ready: false });
    });
  }

  function move() {
    const { wanted } = visit.get();
    busy = true;
    const t = timeline();
    t.call(() => visit.set({ dark: true }));
    t.to({}, { duration: fade });
    // One room in memory: the swap unmounts the old room before the new one loads.
    t.call(() => visit.set({ room: wanted, phase: "entering", standpoint: 0, ready: false }));
    t.call(reveal);
    t.to({}, { duration: fade });
  }

  function step() {
    if (busy) return;
    const s = visit.get();
    if (s.phase === "outside" && s.wanted) enter();
    else if (s.phase === "inside" && s.wanted && s.wanted !== s.room) move();
    else if (s.phase === "inside" && s.wanted !== s.room) leave();
  }

  const offVisit = visit.subscribe(step);
  step();
  return {
    /** The building published the room window's frame: start if one was waiting. */
    poke: step,
    dispose() {
      offVisit();
      tl?.kill();
      visit.reset();
    },
  };
}
