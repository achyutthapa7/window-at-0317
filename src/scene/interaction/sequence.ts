import type { Phase } from "@/scene/timelines/beats";

/**
 * The opening sequence's shared state, read by the scene (camera, hero window) and
 * the DOM (scrim, reader). A tiny external store: no React context has to cross the
 * R3F reconciler, and the per-frame `path` value never re-renders React.
 */
type Snapshot = { phase: Phase; heroOpen: boolean };
type Controller = { select: () => void; back: () => void };

let snapshot: Snapshot = { phase: "idle", heroOpen: false };
let controller: Controller | null = null;
/** Set by the camera rig (CP38): orbiting flies home before the approach starts. */
let gate: ((go: () => void) => void) | null = null;
const listeners = new Set<() => void>();

export const sequence = {
  /** Camera path progress 0..1 (eased), written by the timeline every tick. */
  path: 0,
  get: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  set(next: Snapshot) {
    if (next.phase === snapshot.phase && next.heroOpen === snapshot.heroOpen) return;
    snapshot = next;
    for (const fn of listeners) fn();
  },
  attach(c: Controller | null) {
    controller = c;
  },
  /** Select the current window (hit proxy click, or the DOM button/keyboard). */
  select: () => (gate ? gate(() => controller?.select()) : controller?.select()),
  setGate(g: ((go: () => void) => void) | null) {
    gate = g;
  },
  /** Back to the building (reader close, Escape, browser back). */
  back: () => controller?.back(),
  reset() {
    sequence.path = 0;
    snapshot = { phase: "idle", heroOpen: false };
    for (const fn of listeners) fn();
  },
};
