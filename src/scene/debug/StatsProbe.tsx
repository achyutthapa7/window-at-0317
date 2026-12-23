"use client";

import { useFrame } from "@react-three/fiber";

type SceneStats = { calls: number; triangles: number; geometries: number; textures: number };
declare global {
  interface Window {
    __sceneStats?: SceneStats;
  }
}

/** /lab only: publishes renderer counters for review measurements (guide §15). */
export function StatsProbe() {
  useFrame(({ gl }) => {
    const { render, memory } = gl.info;
    window.__sceneStats = {
      calls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
    };
  });
  return null;
}
