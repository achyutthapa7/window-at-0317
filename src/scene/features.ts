import type { Tier } from "./tier";

/** Environment elements (CP07), individually switchable for review and measurement
 * (`/lab/scene?off=post,fog,city,clouds,wet`). Tiers (CP10) decide the defaults. */
export type Features = {
  post: boolean;
  fog: boolean;
  city: boolean;
  clouds: boolean;
  wet: boolean;
};

export const ALL_FEATURES: Features = {
  post: true,
  fog: true,
  city: true,
  clouds: true,
  wet: true,
};

export function featuresFromOff(off: string | null): Features {
  const disabled = new Set((off ?? "").split(",").filter(Boolean));
  return Object.fromEntries(
    Object.entries(ALL_FEATURES).map(([k]) => [k, !disabled.has(k)]),
  ) as Features;
}

export const DEFAULT_TIER: Tier = "high";
