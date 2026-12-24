import { BUILDING_SLOTS } from "./building.generated";

/**
 * Slot catalog. Identity and story eligibility come from the building GLB's locators
 * (generated: building.generated.ts, CP06). Names only, never positions. The order
 * is facade → floor → bay, which the seeded assignment (assign.ts) depends on.
 */
export type Slot = { id: string; facade: "A" | "B" | "C"; floor: number; bay: number };

/** Per §5.2: 15 of 143 slots stay "lived-in life" and never hold a story. */
export const NEVER_STORY_COUNT = 15;
export const CATALOG_SEED = "w0317-building-v1";

const pad = (n: number) => String(n).padStart(2, "0");
export const slotId = (s: Omit<Slot, "id">) => `WIN_F${pad(s.floor)}_B${pad(s.bay)}_${s.facade}`;

/** FNV-1a: small, stable, deterministic across runtimes. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const facadeOrder = { A: 0, B: 1, C: 2 } as const;
const ordered = [...BUILDING_SLOTS].sort(
  (a, b) => facadeOrder[a.facade] - facadeOrder[b.facade] || a.floor - b.floor || a.bay - b.bay,
);
const toSlot = ({ id, facade, floor, bay }: Slot): Slot => ({ id, facade, floor, bay });

export const STORY_SLOTS: readonly Slot[] = ordered.filter((s) => s.storyEligible).map(toSlot);
export const ALL_SLOT_COUNT = ordered.length;

export function parseSlot(id: string): Slot | null {
  const m = /^WIN_F(\d{2})_B(\d{2})_([ABC])$/.exec(id);
  if (!m) return null;
  return { id, floor: Number(m[1]), bay: Number(m[2]), facade: m[3] as "A" | "B" | "C" };
}
