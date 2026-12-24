"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { sequence } from "./sequence";

type Props = { width: number; height: number; onHover: (hover: boolean) => void };

/**
 * Hit proxy for the current window (guide §7): an invisible plane over the opening,
 * slightly larger so it is easy to hit on touch. Keyboard and screen-reader users get
 * the equivalent DOM control (the canvas is aria-hidden); this is a pointer nicety.
 */
export function WindowPicking({ width, height, onHover }: Props) {
  const [hover, setHover] = useState(false);
  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    onHover(hover);
    return () => {
      document.body.style.cursor = "";
    };
  }, [hover, onHover]);
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHover(true);
  };
  return (
    <mesh
      position={[0, 0, 0.12]}
      onPointerOver={over}
      onPointerOut={() => setHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 4) return; // the end of an orbit drag, not a click
        sequence.select();
      }}
    >
      <planeGeometry args={[width + 0.4, height + 0.4]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}
