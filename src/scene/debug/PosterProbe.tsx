"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Vector3 } from "three";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";

/** Slot rectangle in poster space, 0..1 from the top-left: [left, top, width, height]. */
export type PosterRect = [number, number, number, number];

declare global {
  interface Window {
    /** Poster capture only (art/scripts/render_posters.mjs). */
    __posterSlots?: () => Record<string, PosterRect>;
  }
}

/** The opening is 1.5 × 1.6 m (BUILDING_SPEC §4.1), in the locator's own space. */
const CORNERS = [
  [-0.75, -0.8],
  [0.75, -0.8],
  [-0.75, 0.8],
  [0.75, 0.8],
] as const;

/**
 * Projects every story-eligible slot's opening through the live camera, so the
 * static poster's hotspot sits exactly on the window (CP11). Positions come from the
 * loaded GLB's locators, never from hard-coded values.
 */
export function PosterProbe() {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    window.__posterSlots = () => {
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const out: Record<string, PosterRect> = {};
      for (const slot of BUILDING_SLOTS) {
        const node = scene.getObjectByName(slot.id);
        if (!node || !slot.storyEligible) continue;
        let [x0, y0, x1, y1] = [1, 1, 0, 0];
        for (const [x, y] of CORNERS) {
          const p = new Vector3(x, y, 0).applyMatrix4(node.matrixWorld).project(camera);
          const u = (p.x + 1) / 2;
          const v = (1 - p.y) / 2;
          [x0, y0, x1, y1] = [Math.min(x0, u), Math.min(y0, v), Math.max(x1, u), Math.max(y1, v)];
        }
        if (x1 > 0 && y1 > 0 && x0 < 1 && y0 < 1)
          out[slot.id] = [x0, y0, x1 - x0, y1 - y0].map((n) => Number(n.toFixed(4))) as PosterRect;
      }
      return out;
    };
    return () => {
      delete window.__posterSlots;
    };
  }, [scene, camera]);
  return null;
}
