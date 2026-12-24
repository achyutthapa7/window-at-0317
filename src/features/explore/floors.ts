import { SPACES } from "@content/world/spaces";
import { ROOM_STAGES, type RoomId } from "@content/world/stage";
import { parseSlot } from "@/shared/slots/catalog";

/** One stop of the stairwell's floor picker: its own landing, or another space. */
export type Stop = { floor: number; name: string; label: string } & (
  { href: string } | { standpoint: number }
);

export const ROOF_FLOOR = 12;

const landing = (id: string) => ROOM_STAGES.stairwell.standpoints.findIndex((s) => s.id === id);

const floorName = (n: number) => (n === 0 ? "Ground" : n === ROOF_FLOOR ? "Roof" : `Floor ${n}`);

/**
 * The floor picker's stops, bottom to top (07 §4, §8; CP43): the stairwell's own
 * ground floor and third-floor landing, every apartment that can be entered (its
 * floor read from its window's slot id, never hard-coded), and the roof.
 */
export function stairStops(): Stop[] {
  const stops: Stop[] = [
    { floor: 0, name: floorName(0), label: "The mailboxes", standpoint: landing("entrance") },
    { floor: 3, name: floorName(3), label: "The landing", standpoint: landing("landing") },
    {
      floor: ROOF_FLOOR,
      name: floorName(ROOF_FLOOR),
      label: SPACES.rooftop.title,
      href: "/room/rooftop",
    },
  ];
  for (const id of Object.keys(ROOM_STAGES) as RoomId[]) {
    const slot = parseSlot(ROOM_STAGES[id].anchor);
    if (!slot) continue;
    stops.push({
      floor: slot.floor,
      name: floorName(slot.floor),
      label: SPACES[id].title,
      href: `/room/${id}`,
    });
  }
  return stops.sort((a, b) => a.floor - b.floor);
}
