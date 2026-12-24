"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import type { Tier } from "@/scene/tier";
import { FrameGuard, stepDown } from "./chooseTier";
import { FpsSample } from "./fpsSample";

type Props = {
  tier: Tier;
  onStepDown: (next: Tier) => void;
  /** CP33: one average-FPS sample per page, for the aggregate tier/FPS beacon. */
  onFpsSample?: (fps: number, tier: Tier) => void;
};

/**
 * Runtime guard (guide §6): if FPS stays under the tier's floor for about 3 s, step
 * down one tier. Never steps up during a session (avoids oscillation).
 * It also takes one FPS sample per page and hands it up (no analytics in the scene).
 */
export function PerformanceGuard({ tier, onStepDown, onFpsSample }: Props) {
  const [guard] = useState(() => new FrameGuard(tier));
  const [sample] = useState(() => new FpsSample());
  useEffect(() => guard.setTier(tier), [guard, tier]);
  useFrame((_, dt) => {
    const fps = sample.push(dt);
    if (fps !== null) onFpsSample?.(fps, tier);
    if (!guard.push(dt)) return;
    const next = stepDown(tier);
    if (next) onStepDown(next);
  });
  return null;
}
