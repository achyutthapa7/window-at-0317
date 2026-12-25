import { publicEnv } from "@/shared/env";
import manifest from "./assets.manifest.json";

/**
 * Runtime asset URLs. All come from NEXT_PUBLIC_ASSET_BASE_URL (CLAUDE.md).
 * Hashed file names are written by art/scripts/optimize.mjs into assets.manifest.json,
 * so they can be cached immutably.
 */
const base = publicEnv.NEXT_PUBLIC_ASSET_BASE_URL;

type LightmapSet = Record<string, { url: string; intensity: number }>;
function lightmapSet(set: LightmapSet): LightmapSet {
  return Object.fromEntries(
    Object.entries(set).map(([group, lm]) => [
      group,
      { url: `${base}/${lm.url}`, intensity: lm.intensity },
    ]),
  );
}

type Lightmap = { url: string; intensity: number };
/** CP47: `lightmapLow`, the half-resolution bake for the low tier (07 §9). CP59:
 * `modelLow`, a room with its own PBR texture sets at half size, without normal maps. */
type RoomAsset = { model: string; modelLow?: string; lightmap: Lightmap; lightmapLow?: Lightmap };
/** CP39: one GLB + baked lightmap per explorable room (art/scripts/build_room.py). */
function roomSet(rooms: Record<string, RoomAsset>): Record<string, RoomAsset> {
  return Object.fromEntries(
    Object.entries(rooms).map(([id, r]) => [
      id,
      {
        model: `${base}/${r.model}`,
        ...(r.modelLow ? { modelLow: `${base}/${r.modelLow}` } : {}),
        lightmap: { url: `${base}/${r.lightmap.url}`, intensity: r.lightmap.intensity },
        ...(r.lightmapLow
          ? {
              lightmapLow: {
                url: `${base}/${r.lightmapLow.url}`,
                intensity: r.lightmapLow.intensity,
              },
            }
          : {}),
      },
    ]),
  );
}

type GlimpseManifest = {
  lightmap: Lightmap;
  lightmapLow: Lightmap;
  sets: Record<string, { model: string; modelLow: string }>;
};
const at = (lm: Lightmap): Lightmap => ({ url: `${base}/${lm.url}`, intensity: lm.intensity });
/** CP61: the glimpse sets, one GLB each, sharing one baked lightmap (split_glimpses.mjs). */
function glimpseSet(g: GlimpseManifest) {
  return {
    lightmap: at(g.lightmap),
    lightmapLow: at(g.lightmapLow),
    sets: Object.fromEntries(
      Object.entries(g.sets).map(([id, s]) => [
        id,
        { model: `${base}/${s.model}`, modelLow: `${base}/${s.modelLow}` },
      ]),
    ) as Record<string, { model: string; modelLow: string }>,
  };
}

export const ASSETS = {
  building: `${base}/${manifest.building}`,
  city: `${base}/${manifest.city}`,
  /** CP55: the near neighbours seen from a room's window (art/scripts/build_views.py). */
  views: `${base}/${manifest.views}`,
  hero: `${base}/${manifest.hero}`,
  heroLightmap: {
    url: `${base}/${manifest.heroLightmap.url}`,
    intensity: manifest.heroLightmap.intensity,
  },
  /** Low tier (CP10): no normal maps, half-resolution textures. */
  buildingLow: `${base}/${manifest.buildingLow}`,
  /** Baked night lightmaps (KTX2) and the scale that undoes their normalisation. */
  lightmaps: lightmapSet(manifest.lightmaps),
  /** Low tier: the same bake at half resolution (1K facade, guide §6). */
  lightmapsLow: lightmapSet(manifest.lightmapsLow),
  /** Interior room atlas (render_interiors.py) and its projection constants. */
  interiors: { ...manifest.interiors, url: `${base}/${manifest.interiors.url}` },
  rooms: roomSet(manifest.rooms),
  glimpses: glimpseSet(manifest.glimpses),
  /** Basis Universal transcoder for KTX2 textures (copied from three/examples). */
  basisTranscoder: `${base}/basis/`,
} as const;
