"use client";

/**
 * Distance haze (guide §1: "atmospheric depth, restrained"). Linear fog: under 1% on
 * the building (~65 m), about 10% / 25% / 55% on the three city layers (300 / 600 /
 * 1,200 m), so they separate in depth. The sky ignores fog; it carries the horizon colour.
 */
export const FOG = { color: "#0d1422", near: 60, far: 2100 } as const;

export function Atmosphere() {
  return <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />;
}
