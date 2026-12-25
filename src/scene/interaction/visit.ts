import type { VisitRoom } from "@content/world/stage";

/**
 * Room visits (07 §2, CP39): the wanted room comes from the URL (the shell); the
 * director plays the enter/exit transitions and writes the phase. The DOM reads
 * `dark` (the fade) and the standpoint; look input is queued per frame like `explore`.
 */
export type VisitPhase = "outside" | "entering" | "inside" | "leaving";
type Snapshot = {
  /** The room the URL asks for (null: the exterior). */
  wanted: VisitRoom | null;
  /** The room currently loaded or shown (null: none in memory). */
  room: VisitRoom | null;
  phase: VisitPhase;
  standpoint: number;
  dark: boolean;
  /** The room's GLB and lightmap are loaded (RoomHost). */
  ready: boolean;
};

const INITIAL: Snapshot = {
  wanted: null,
  room: null,
  phase: "outside",
  standpoint: 0,
  dark: false,
  ready: false,
};
let snapshot: Snapshot = INITIAL;
let look = { dYaw: 0, dPitch: 0 };
let zoom = 1;
const listeners = new Set<() => void>();

export const visit = {
  /** The server/first-render snapshot (no visit). */
  server: () => INITIAL,
  /** Flight progress 0..1 (entering: to the window; leaving: back out), per tick. */
  flight: 0,
  /** True while the approach flight (not the orbit) drives the exterior camera. */
  flying: false,
  get: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  set(next: Partial<Snapshot>) {
    const merged = { ...snapshot, ...next };
    const keys = Object.keys(merged) as (keyof Snapshot)[];
    if (keys.every((k) => merged[k] === snapshot[k])) return;
    snapshot = merged;
    for (const fn of listeners) fn();
  },
  want(room: VisitRoom | null) {
    visit.set({ wanted: room });
  },
  go(standpoint: number) {
    look = { dYaw: 0, dPitch: 0 };
    visit.set({ standpoint });
  },
  look(d: { dYaw?: number; dPitch?: number }) {
    if (snapshot.phase !== "inside") return;
    look = { dYaw: look.dYaw + (d.dYaw ?? 0), dPitch: look.dPitch + (d.dPitch ?? 0) };
  },
  takeLook() {
    const out = look;
    look = { dYaw: 0, dPitch: 0 };
    return out;
  },
  /** CP51: pinch, wheel or + and −: a field-of-view factor (< 1 looks closer). */
  zoom(factor: number) {
    if (snapshot.phase !== "inside") return;
    zoom *= factor;
  },
  takeZoom() {
    const out = zoom;
    zoom = 1;
    return out;
  },
  /** Back to the exterior state; the URL's wish survives (the director re-runs it). */
  reset() {
    visit.flight = 0;
    visit.flying = false;
    look = { dYaw: 0, dPitch: 0 };
    zoom = 1;
    snapshot = { ...INITIAL, wanted: snapshot.wanted };
    for (const fn of listeners) fn();
  },
};
