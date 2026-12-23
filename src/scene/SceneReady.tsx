"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

type Props = { onReady?: () => void; onContextLost?: () => void };

/**
 * Mounted inside the building's Suspense boundary: once it renders, the building is
 * loaded. Fires `onReady` after a few frames (shader compile and texture uploads are
 * done), so the poster fades over a finished image (CP11). Also reports WebGL context
 * loss, after which the shell falls back to the static poster.
 */
export function SceneReady({ onReady, onContextLost }: Props) {
  const frames = useRef(0);
  const fired = useRef(false);
  const canvas = useThree((s) => s.gl.domElement);
  useFrame(() => {
    frames.current += 1;
    if (!fired.current && frames.current >= 3) {
      fired.current = true;
      onReady?.();
    }
  });
  useEffect(() => {
    if (!onContextLost) return;
    const lost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, onContextLost]);
  return null;
}
