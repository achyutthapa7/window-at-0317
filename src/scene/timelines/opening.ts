import { gsap } from "gsap";
import { sequence } from "@/scene/interaction/sequence";
import { BEATS, heroOpenAt, phaseAt } from "./beats";

/**
 * approachWindow + openWindow + returnToBuilding as one GSAP timeline (D4): `select`
 * plays it forward, `back` reverses it from wherever the playhead is, so a fast "back"
 * mid-approach retraces the path cleanly. Reduced motion: no flight, only the 250 ms
 * cross-fade (the DOM fades on the phase), camera stays.
 */
export function createOpening(reduced: boolean) {
  // Beats keep wall-clock timing on a janky device (skipping frames) instead of
  // stretching into slow motion: GSAP's default lag smoothing caps a slow frame at
  // 33 ms, so at 1 FPS the 2.5 s return took over a minute (D60).
  gsap.ticker.lagSmoothing(0);
  const progress = { path: 0 };
  const tl = gsap.timeline({
    paused: true,
    onUpdate: sync,
    onComplete: sync,
    onReverseComplete: sync,
  });
  if (reduced) {
    tl.to({}, { duration: BEATS.reducedSeconds });
  } else {
    tl.to(
      progress,
      {
        path: 1,
        duration: BEATS.approachEnd - BEATS.approachStart,
        ease: "power2.inOut", // eased in-out, no overshoot (guide §8)
      },
      BEATS.approachStart,
    );
    tl.to({}, { duration: BEATS.end - BEATS.approachEnd }, BEATS.approachEnd); // hand-off tail
  }

  function sync() {
    sequence.path = progress.path;
    const t = tl.time();
    sequence.set({
      phase: phaseAt(t, tl.reversed() && t > 0, reduced),
      heroOpen: heroOpenAt(t, reduced),
    });
  }

  const controller = {
    select() {
      tl.timeScale(1).play();
    },
    back() {
      if (tl.time() === 0) return;
      // Return is ~2.5 s for the whole 4 s timeline (guide §8 beat 5).
      tl.timeScale(reduced ? 1 : BEATS.end / BEATS.returnSeconds).reverse();
      // Publish "returning" now: on a slow frame the next tick may already be past it.
      sync();
    },
  };
  sequence.attach(controller);
  return {
    timeline: tl,
    dispose() {
      sequence.attach(null);
      tl.kill();
      sequence.reset();
    },
  };
}
