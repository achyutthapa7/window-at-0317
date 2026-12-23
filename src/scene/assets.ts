import { publicEnv } from "@/shared/env";

/** Runtime asset URLs. All come from NEXT_PUBLIC_ASSET_BASE_URL (CLAUDE.md). */
const base = publicEnv.NEXT_PUBLIC_ASSET_BASE_URL;

export const ASSETS = {
  // Raw export for CP03. CP04's optimize step replaces it with a hashed, compressed file.
  building: `${base}/models/building.glb`,
} as const;
