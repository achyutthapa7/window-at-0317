"use client";

import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useSyncExternalStore } from "react";
import { ASSETS } from "@/scene/assets";
import { visit } from "@/scene/interaction/visit";
import { extendLoader } from "@/scene/loaders";

const insideOf = () => visit.get().phase === "inside";

/**
 * CP55 (docs/08 §10): the near neighbours across the courtyard and the street, seen
 * from a room's window (art/scripts/build_views.py). Shown only while the visitor is
 * inside a room, so they never stand in front of the building's own views; the
 * distant city stays behind them. Emissive only: 3 draw calls.
 */
export function Views() {
  const gl = useThree((s) => s.gl);
  const inside = useSyncExternalStore(visit.subscribe, insideOf, () => false);
  const { scene } = useGLTF(ASSETS.views, false, false, extendLoader(gl));
  return <primitive object={scene} visible={inside} />;
}
