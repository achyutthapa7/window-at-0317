"use client";

import dynamic from "next/dynamic";

declare global {
  interface Window {
    __posterReady?: boolean;
  }
}

const SceneRoot = dynamic(() => import("@/scene/SceneRoot").then((m) => m.SceneRoot), {
  ssr: false,
});

const AMBIENT = {};
const markReady = () => {
  // A few more frames for the hero-less, still scene to settle its last uploads.
  setTimeout(() => (window.__posterReady = true), 1500);
};

/**
 * `/lab/scene?poster=1`: the exact frame the posters are captured from (CP11). High
 * tier at 2× DPR, all motion stilled, the ambient pattern only (no current window:
 * the poster is the same every day, the current window lights up after the fade).
 */
export function LabPoster() {
  return (
    <div style={{ position: "fixed", inset: 0 }} aria-hidden="true" data-testid="lab-stage">
      <SceneRoot slotStates={AMBIENT} tier="high" still dpr={2} posterProbe onReady={markReady} />
    </div>
  );
}
