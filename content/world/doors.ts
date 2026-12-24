import type { RoomId } from "./stage";

/**
 * The DOM side of a space that stays closed until the clue chain opens it (07 §5 step
 * 6, CP44). Fiction, labelled as such where it is shown. The way in is the door
 * itself: its discovery in the space outside (`from`) offers the way in once opened.
 * No button appears anywhere else.
 */
export type Door = {
  /** The space the door is in. */
  readonly from: RoomId;
  /** That space's discovery for the door (tapping the door in 3D picks it). */
  readonly discovery: string;
  /** Shown at the locked space's own address while it is closed on this device. */
  readonly locked: { readonly title: string; readonly body: string; readonly back: string };
  /** Added to the door's panel once the space is open. */
  readonly opened: string;
  readonly enter: string;
};

export const DOORS: Readonly<Partial<Record<RoomId, Door>>> = {
  "307": {
    from: "stairwell",
    discovery: "stairwell-door307",
    locked: {
      title: "A locked door",
      body: "The door of 307 is locked, and nobody answers. From the landing there is only the brass number to see, and the clean mat in front of it.",
      back: "Back to the stairs",
    },
    opened:
      "A thin line of warm light shows under the door now, and the small brass key from the drawer in 404 turns in the lock.",
    enter: "Go into 307",
  },
};

/** The door whose discovery this is, with the space behind it, if any. */
export function doorOf(discovery: string): { space: RoomId; door: Door } | null {
  for (const [space, door] of Object.entries(DOORS) as [RoomId, Door][]) {
    if (door.discovery === discovery) return { space, door };
  }
  return null;
}
