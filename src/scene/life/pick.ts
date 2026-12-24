import { ROOM_STAGES } from "@content/world/stage";
import { hash } from "@/shared/slots/catalog";
import type { SlotMeta } from "@/shared/slots/fromGltf";

/**
 * Which windows carry the exterior's slow loops (07 §7, CP45). Deterministic from the
 * slot ids, so every visitor sees the same building:
 * - `sway`: 4 lit windows whose side curtains move in a slow draught;
 * - `silhouette`: 2 lit windows with drawn sheers and someone crossing the room;
 * - `switching`: 5 dark windows whose lights come on and go off on a slow schedule.
 * Never a story slot for the switching lights (the release owns those), never an
 * explorable room's window (its own state is the world's), and never two loops on one
 * window. Picks spread out: no two share a floor and bay (the front and back window of
 * one flat). The shader shows sway and silhouettes only while the slot is "inhabited".
 */
export const LIFE_COUNTS = { sway: 4, silhouette: 2, switching: 5 } as const;

export type LifeChoice = { sway: string[]; silhouette: string[]; switching: string[] };

const ROOM_WINDOWS = new Set<string>(Object.values(ROOM_STAGES).map((s) => s.anchor));

const ranked = (slots: readonly SlotMeta[], salt: string) =>
  [...slots].sort(
    (a, b) => hash(`${salt}:${a.id}`) - hash(`${salt}:${b.id}`) || (a.id < b.id ? -1 : 1),
  );

export function pickLife(slots: readonly SlotMeta[]): LifeChoice {
  const open = slots.filter((s) => !ROOM_WINDOWS.has(s.id));
  // An explorable room's flat keeps its own light (its other windows included).
  const used = new Set<string>(
    slots.filter((s) => ROOM_WINDOWS.has(s.id)).map((s) => `${s.floor}:${s.bay}`),
  );
  const take = (from: readonly SlotMeta[], n: number) => {
    const out: string[] = [];
    for (const s of from) {
      const flat = `${s.floor}:${s.bay}`;
      if (out.length === n) break;
      if (used.has(flat)) continue;
      used.add(flat);
      out.push(s.id);
    }
    return out;
  };
  const lit = ranked(
    open.filter((s) => s.lit),
    "life-lit",
  );
  const sway = take(lit, LIFE_COUNTS.sway);
  const silhouette = take(lit, LIFE_COUNTS.silhouette);
  const dark = ranked(
    open.filter((s) => !s.lit && !s.storyEligible),
    "life-switch",
  );
  const switching = take(dark, LIFE_COUNTS.switching);
  return { sway, silhouette, switching };
}

/** Per-instance loop code for the interior shader: 0 none, 1 sway, 2 silhouette. */
export function lifeCode(id: string, choice: LifeChoice): number {
  if (choice.sway.includes(id)) return 1;
  if (choice.silhouette.includes(id)) return 2;
  return 0;
}
