import { hash, parseSlot, STORY_SLOTS, type Slot } from "./catalog";

/**
 * Seeded scatter with constraints (BUILDING_SPEC §5.3, Q4). Pure and deterministic
 * given the cycle date and the history, so tests can reproduce every choice.
 */
export type AssignInput = {
  cycleDate: string;
  /** Slots of earlier cycles, oldest first (released or scheduled). */
  recent: string[];
  /** Slots that can never be assigned again (released, or active elsewhere). */
  used: ReadonlySet<string>;
  /** How many cycles have been scheduled before this one (launch preference). */
  cycleIndex: number;
};

const near = (a: Slot, b: Slot) =>
  a.facade === b.facade && Math.abs(a.floor - b.floor) <= 2 && Math.abs(a.bay - b.bay) <= 2;

export function assignSlot({ cycleDate, recent, used, cycleIndex }: AssignInput): string | null {
  const free = STORY_SLOTS.filter((s) => !used.has(s.id));
  if (free.length === 0) return null;
  const last3 = recent
    .slice(-3)
    .map(parseSlot)
    .filter((s): s is Slot => s !== null);
  const last30 = recent
    .slice(-30)
    .map(parseSlot)
    .filter((s): s is Slot => s !== null);
  const perFloor = (floor: number) => last30.filter((s) => s.floor === floor).length;

  const rules: ((s: Slot) => boolean)[] = [
    (s) => !last3.some((r) => near(r, s)),
    (s) => perFloor(s.floor) < 14,
    (s) => cycleIndex >= 30 || (s.facade === "A" && s.floor >= 3 && s.floor <= 9),
  ];
  // Apply every rule; if nothing survives, relax from the last (preference) backwards.
  let candidates: Slot[] = [];
  for (let keep = rules.length; keep >= 0 && candidates.length === 0; keep -= 1) {
    candidates = free.filter((s) => rules.slice(0, keep).every((rule) => rule(s)));
  }
  const ranked = candidates.sort((a, b) => hash(cycleDate + a.id) - hash(cycleDate + b.id));
  return ranked[0]?.id ?? null;
}
