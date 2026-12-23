/** Look-dev parameters (tuned in /lab; spec §7, guide §4 "exposure discipline"). */
export type Look = {
  /** Renderer exposure (AgX tone mapping). */
  exposure: number;
  /** Multiplier on the baked lightmaps' recorded scale. */
  lightmap: number;
  /** Multiplier on emissive interiors (lived-in panes, stair, lamps). */
  emissive: number;
};

export const DEFAULT_LOOK: Look = { exposure: 1.2, lightmap: 1.0, emissive: 0.45 };
