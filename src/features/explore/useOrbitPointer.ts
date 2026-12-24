"use client";

import { useEffect } from "react";
import { DRAG_DEG_PER_PX } from "@/scene/camera/orbitMath";
import { explore } from "@/scene/interaction/explore";

const DRAG_SLOP_PX = 4;
/** Drags that start on these never orbit: they keep their own behaviour. */
const INTERACTIVE =
  "a, button, input, textarea, select, label, summary, dialog, [contenteditable], [data-no-orbit]";

/**
 * Orbit input from the page (CP38, D66): the stage is aria-hidden and takes no pointer
 * events, so drags are read on the document and queued in `explore`. One pointer
 * orbits, a pinch zooms, a two-finger drag does nothing (07 §9); the wheel zooms.
 */
export function useOrbitPointer(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let spread = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element | null)?.closest?.(INTERACTIVE)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) moved = 0;
      if (pointers.size === 2) spread = distance(pointers);
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const now = distance(pointers);
        if (spread > 0 && now > 0) explore.input({ zoom: spread / now });
        spread = now;
        return;
      }
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < DRAG_SLOP_PX) return;
      e.preventDefault(); // no text selection while orbiting
      explore.input({ dYaw: -dx * DRAG_DEG_PER_PX, dPitch: dy * DRAG_DEG_PER_PX });
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      spread = 0;
    };
    const root = document.documentElement;
    const overflows = root.scrollHeight > window.innerHeight + 1;
    const wheel = (e: WheelEvent) => {
      // An overflowing page keeps wheel scrolling; + and − still zoom.
      if (overflows || e.ctrlKey || (e.target as Element | null)?.closest?.(INTERACTIVE)) return;
      e.preventDefault();
      explore.input({ zoom: Math.exp(Math.max(-100, Math.min(100, e.deltaY)) * 0.002) });
    };
    // CSS touch-action: drags orbit instead of scrolling; if the page overflows (a
    // small phone), vertical swipes still scroll (`pan-y`) so no content is trapped.
    root.dataset.orbit = overflows ? "pan-y" : "none";
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointermove", move, { passive: false });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    document.addEventListener("wheel", wheel, { passive: false });
    return () => {
      delete root.dataset.orbit;
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      document.removeEventListener("wheel", wheel);
    };
  }, [enabled]);
}

function distance(p: Map<number, { x: number; y: number }>): number {
  const [a, b] = [...p.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
