import { publicEnv } from "@/shared/env";
import manifest from "./assets.manifest.json";

/**
 * Runtime asset URLs. All come from NEXT_PUBLIC_ASSET_BASE_URL (CLAUDE.md).
 * Hashed file names are written by art/scripts/optimize.mjs into assets.manifest.json,
 * so they can be cached immutably.
 */
const base = publicEnv.NEXT_PUBLIC_ASSET_BASE_URL;

export const ASSETS = {
  building: `${base}/${manifest.building}`,
  city: `${base}/${manifest.city}`,
  hero: `${base}/${manifest.hero}`,
  heroLightmap: {
    url: `${base}/${manifest.heroLightmap.url}`,
    intensity: manifest.heroLightmap.intensity,
  },
  /** Baked night lightmaps (KTX2) and the scale that undoes their normalisation. */
  lightmaps: Object.fromEntries(
    Object.entries(manifest.lightmaps).map(([group, lm]) => [
      group,
      { url: `${base}/${lm.url}`, intensity: lm.intensity },
    ]),
  ) as Record<string, { url: string; intensity: number }>,
  /** Interior room atlas (render_interiors.py) and its projection constants. */
  interiors: { ...manifest.interiors, url: `${base}/${manifest.interiors.url}` },
  /** Basis Universal transcoder for KTX2 textures (copied from three/examples). */
  basisTranscoder: `${base}/basis/`,
} as const;
