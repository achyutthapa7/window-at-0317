"use client";

import { useLoader, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { KTX2Loader } from "three-stdlib";
import { prepareLightmap, type Lightmap } from "./lightmapMaterials";
import { ASSETS } from "@/scene/assets";

const groups = Object.keys(ASSETS.lightmaps);

/** Loads every baked lightmap (suspends). Lightmaps use the second UV set (UV2). */
export function useLightmaps(): Record<string, Lightmap> {
  const gl = useThree((s) => s.gl);
  const textures = useLoader(
    KTX2Loader,
    groups.map((g) => ASSETS.lightmaps[g]!.url),
    (loader) => {
      loader.setTranscoderPath(ASSETS.basisTranscoder).detectSupport(gl);
    },
  );
  // Stable identity: consumers memoize material setup on it.
  return useMemo(
    () =>
      Object.fromEntries(
        groups.map((g, i) => {
          const texture = prepareLightmap(textures[i]!);
          return [g, { texture, intensity: ASSETS.lightmaps[g]!.intensity }];
        }),
      ),
    [textures],
  );
}
