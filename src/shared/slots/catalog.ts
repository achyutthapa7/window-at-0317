/**
 * PROVISIONAL slot catalog from docs/art/BUILDING_SPEC.md §5.2 (awaiting owner
 * approval). Names only, never positions: CP06 replaces this list with one
 * generated from the GLB locators, and the assignment rules below stay the same.
 */
export type Slot = { id: string; facade: "A" | "B"; floor: number; bay: number };

const FLOORS = 11;
const BAYS = { A: 9, B: 4 } as const;
/** Per §5.2: 15 of 143 slots stay "lived-in life" and never hold a story. */
const NEVER_STORY_COUNT = 15;
const CATALOG_SEED = "w0317-building-v1";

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

function allSlots(): Slot[] {
  const slots: Slot[] = [];
  for (const facade of ["A", "B"] as const)
    for (let floor = 1; floor <= FLOORS; floor += 1)
      for (let bay = 1; bay <= BAYS[facade]; bay += 1)
        slots.push({ id: slotId({ facade, floor, bay }), facade, floor, bay });
  return slots;
}

/** One never-story slot per floor, then the rest by seed, to reach 15. */
function neverStory(slots: Slot[]): Set<string> {
  const ranked = [...slots].sort((a, b) => hash(CATALOG_SEED + a.id) - hash(CATALOG_SEED + b.id));
  const chosen = new Set<string>();
  for (let floor = 1; floor <= FLOORS; floor += 1) {
    chosen.add(ranked.find((s) => s.floor === floor)!.id);
  }
  for (const s of ranked) {
    if (chosen.size >= NEVER_STORY_COUNT) break;
    chosen.add(s.id);
  }
  return chosen;
}

const ALL = allSlots();
const NEVER = neverStory(ALL);

export const STORY_SLOTS: readonly Slot[] = ALL.filter((s) => !NEVER.has(s.id));
export const ALL_SLOT_COUNT = ALL.length;

export function parseSlot(id: string): Slot | null {
  const m = /^WIN_F(\d{2})_B(\d{2})_([AB])$/.exec(id);
  if (!m) return null;
  return { id, floor: Number(m[1]), bay: Number(m[2]), facade: m[3] as "A" | "B" };
}
