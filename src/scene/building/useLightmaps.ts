"use client";

import { useMemo } from "react";
import { ASSETS } from "@/scene/assets";
import { prepareLightmap, type Lightmap } from "./lightmapMaterials";
import { useKtx2 } from "./useKtx2";

const groups = Object.keys(ASSETS.lightmaps);

/** Loads every baked lightmap (suspends). Lightmaps use the second UV set (UV2).
 * `low`: the half-resolution set of the low tier (CP10). */
export function useLightmaps(low = false): Record<string, Lightmap> {
  const set = low ? ASSETS.lightmapsLow : ASSETS.lightmaps;
  const textures = useKtx2(groups.map((g) => set[g]!.url));
  // Stable identity: consumers memoize material setup on it.
  return useMemo(
    () =>
      Object.fromEntries(
        groups.map((g, i) => {
          const texture = prepareLightmap(textures[i]!);
          return [g, { texture, intensity: set[g]!.intensity }];
        }),
      ),
    [textures, set],
  );
}
