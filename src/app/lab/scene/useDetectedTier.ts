"use client";

import { useEffect, useState } from "react";
import { detectTier } from "@/scene/quality/detectTier";
import type { Tier } from "@/scene/tier";

declare global {
  interface Window {
    /** Lab/e2e only: the active tier after detection and any guard step-down. */
    __sceneTier?: Tier;
  }
}

/** Lab: detect the initial tier like the app will. Static falls back to low here; the
 * real non-WebGL fallback is CP11. */
export function useDetectedTier(enabled: boolean): Tier | null {
  const [tier, setTier] = useState<Tier | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void detectTier().then((t) => live && setTier(t === "static" ? "low" : t));
    return () => {
      live = false;
    };
  }, [enabled]);
  return tier;
}

export function reportTier(tier: Tier) {
  window.__sceneTier = tier;
}
