"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

type SceneStats = { calls: number; triangles: number; geometries: number; textures: number };
declare global {
  interface Window {
    __sceneStats?: SceneStats;
    __sceneHistogram?: number[];
  }
}

export const HISTOGRAM_BINS = 32;

/**
 * /lab only. Publishes renderer counters, and about once a second a 32-bin luminance
 * histogram of the displayed frame (guide §4: dark-but-readable, never crushed black).
 * Runs after the frame is drawn (priority 2; it draws the frame itself when no
 * composer does) so the pixels can be read right after the draw.
 */
type Props = {
  onHistogram?: (bins: number[]) => void;
  /** False when an EffectComposer already renders the frame (priority 1). */
  render?: boolean;
};

export function StatsProbe({ onHistogram, render: renders = true }: Props) {
  const frame = useRef(0);
  useFrame(({ gl, scene, camera }) => {
    // Count every pass of the frame (reflection, composer), not only the last one.
    gl.info.autoReset = false;
    if (renders) gl.render(scene, camera);
    const { render, memory } = gl.info;
    window.__sceneStats = {
      calls: render.calls,
      triangles: render.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
    };
    gl.info.reset();
    if (frame.current++ % 60 !== 0) return;
    const ctx = gl.getContext();
    const w = ctx.drawingBufferWidth;
    const h = ctx.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
    const bins = new Array<number>(HISTOGRAM_BINS).fill(0);
    for (let i = 0; i < px.length; i += 4 * 7) {
      const y = 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!;
      bins[Math.min(HISTOGRAM_BINS - 1, Math.floor((y / 256) * HISTOGRAM_BINS))]!++;
    }
    window.__sceneHistogram = bins;
    onHistogram?.(bins);
  }, 2);
  return null;
}
