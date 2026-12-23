"use client";

import { getGPUTier } from "detect-gpu";
import { publicEnv } from "@/shared/env";
import { chooseTier, type DeviceSignals, type TierChoice } from "./chooseTier";

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

/**
 * Reads the device signals and picks the initial tier (guide §6). The GPU benchmark
 * data is self-hosted under the asset base (no third-party request; D60).
 */
export async function detectTier(simple = false): Promise<TierChoice> {
  const nav = navigator as NavigatorHints;
  const webgl2 = hasWebGL2();
  let gpuTier: number | null = null;
  let mobile = window.matchMedia("(pointer: coarse)").matches;
  if (webgl2) {
    try {
      const r = await getGPUTier({
        benchmarksURL: `${publicEnv.NEXT_PUBLIC_ASSET_BASE_URL}/gpu-benchmarks`,
      });
      gpuTier =
        r.type === "BENCHMARK" || r.type === "FALLBACK"
          ? r.tier
          : r.type === "BLOCKLISTED"
            ? 0
            : null;
      mobile = mobile || Boolean(r.isMobile);
    } catch {
      gpuTier = null; // benchmarks unavailable: chooseTier is cautious with unknown GPUs
    }
  }
  const signals: DeviceSignals = {
    webgl2,
    gpuTier,
    mobile,
    deviceMemory: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    simple: simple || Boolean(nav.connection?.saveData),
  };
  return chooseTier(signals);
}

function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}
