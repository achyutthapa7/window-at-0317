import { BUILDING_SLOTS } from "@/shared/slots/building.generated";

/**
 * Visual window states (guide §5). `removed` renders as `dark` (no special marker).
 * The scene only receives public, already-released information (CLAUDE.md): which
 * slot is current and which are archived. Never a future slot.
 * `cooling` (CP19, continued) is the previous window during the 03:17 release: it dims
 * from its `current` light to `archived`, driven by one shared uniform (`uCool`).
 * `pointed` (CP50) is a room's window under the pointer, or chosen in the directory:
 * warm and a little brighter than a lived-in window, curtains open. Never a story slot.
 */
export type SlotState =
  "dark" | "inhabited" | "archived" | "current" | "expectant" | "removed" | "cooling" | "pointed";

export const STATE_CODE: Record<SlotState, number> = {
  dark: 0,
  inhabited: 1,
  archived: 2,
  current: 3,
  expectant: 4,
  removed: 0,
  cooling: 5,
  pointed: 6,
};

export type SlotStates = Readonly<Record<string, SlotState>>;

/** Ambient life: the static lived-in pattern (its spill is baked, D55). */
export function baseStates(): Record<string, SlotState> {
  return Object.fromEntries(BUILDING_SLOTS.map((s) => [s.id, s.lit ? "inhabited" : "dark"]));
}

/** Story states override ambient life; anything not mentioned keeps its base state. */
export function resolveStates(overrides: SlotStates): Record<string, SlotState> {
  return { ...baseStates(), ...overrides };
}
