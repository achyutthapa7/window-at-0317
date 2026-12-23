"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import type { Tier } from "@/scene/tier";
import { FrameGuard, stepDown } from "./chooseTier";

type Props = { tier: Tier; onStepDown: (next: Tier) => void };

/**
 * Runtime guard (guide §6): if FPS stays under the tier's floor for about 3 s, step
 * down one tier. Never steps up during a session (avoids oscillation).
 */
export function PerformanceGuard({ tier, onStepDown }: Props) {
  const [guard] = useState(() => new FrameGuard(tier));
  useEffect(() => guard.setTier(tier), [guard, tier]);
  useFrame((_, dt) => {
    if (!guard.push(dt)) return;
    const next = stepDown(tier);
    if (next) onStepDown(next);
  });
  return null;
}
