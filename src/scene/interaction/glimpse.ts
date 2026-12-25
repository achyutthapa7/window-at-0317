import type { GlimpseId } from "@content/world/windows";
import type { SlotFrame } from "@/scene/camera/pose";

/**
 * A glimpse (CP58, tier B, D87): the camera comes up to a lit window of the building,
 * stops at the glass and looks in, then goes back to where it was. The DOM opens and
 * closes it (`open`, `close`); the scene's director (`timelines/glimpse.ts`) flies the
 * camera and writes the phase. Without the live scene no director is attached, so a
 * glimpse is simply "there" (its words show) and closes at once.
 *
 * Phases: closed → going (the orbit turns, then the flight) → there → back → closed.
 */
export type GlimpsePhase = "closed" | "going" | "there" | "back";
type Snapshot = { id: GlimpseId | null; phase: GlimpsePhase };

const CLOSED: Snapshot = { id: null, phase: "closed" };
let snapshot: Snapshot = CLOSED;
let directors = 0;
const listeners = new Set<() => void>();

export const glimpse = {
  server: () => CLOSED,
  get: () => snapshot,
  /** The window's placement for the camera, while a glimpse flies (written by the director). */
  frame: null as SlotFrame | null,
  /** Flight progress 0 (the orbit pose facing the window) .. 1 (at the glass). */
  flight: 0,
  /** True while the flight, not the orbit, drives the camera. */
  flying: false,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  set(next: Partial<Snapshot>) {
    const merged = { ...snapshot, ...next };
    if (merged.id === snapshot.id && merged.phase === snapshot.phase) return;
    snapshot = merged;
    for (const fn of listeners) fn();
  },
  /** True from the moment a glimpse is asked for until the camera is back. */
  active: () => snapshot.phase !== "closed",
  /** Look through a window. Ignored while another glimpse is open or on its way. */
  open(id: GlimpseId) {
    if (snapshot.phase !== "closed") return;
    glimpse.set({ id, phase: directors > 0 ? "going" : "there" });
  },
  /** Step back from the glass. */
  close() {
    if (snapshot.phase === "closed" || snapshot.phase === "back") return;
    if (directors > 0) glimpse.set({ phase: "back" });
    else glimpse.set(CLOSED);
  },
  /** The scene's director registers while it is mounted (the live scene). */
  attach() {
    directors++;
    return () => {
      directors--;
      glimpse.frame = null;
      glimpse.flight = 0;
      glimpse.flying = false;
      glimpse.set(CLOSED);
    };
  },
};
