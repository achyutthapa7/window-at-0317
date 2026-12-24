/**
 * Exterior exploration state (07 §2, CP38), shared by the camera rig and the DOM
 * (hint, reset control, keyboard). A tiny external store like `sequence`: input deltas
 * are queued here and consumed once per frame by the rig, so React never re-renders
 * per pointer move.
 */
export type ExploreMode = "overview" | "orbit" | "returning";
type Snapshot = { mode: ExploreMode; touched: boolean; enabled: boolean };
export type OrbitInput = { dYaw: number; dPitch: number; zoom: number };

let snapshot: Snapshot = { mode: "overview", touched: false, enabled: false };
let pending: OrbitInput = { dYaw: 0, dPitch: 0, zoom: 1 };
const listeners = new Set<() => void>();
/** CP39: an orbit the rig should fly to (room entry), with a callback on arrival. */
export type Aim = { orbit: { yaw: number; pitch: number; radius: number }; done: () => void };
let aim: Aim | null = null;

function set(next: Partial<Snapshot>) {
  const merged = { ...snapshot, ...next };
  if (
    merged.mode === snapshot.mode &&
    merged.touched === snapshot.touched &&
    merged.enabled === snapshot.enabled
  )
    return;
  snapshot = merged;
  for (const fn of listeners) fn();
}

export const explore = {
  get: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** Written by the shell: the exterior route with the live scene (CP38). The rig
   * flies home when the orbit is disabled, unless a room visit takes over (CP39). */
  setEnabled(enabled: boolean) {
    set({ enabled });
  },
  /** Fly the orbit to `orbit` (room entry); `done` runs once the camera is there. */
  aim(next: Aim) {
    aim = next;
    set({ mode: "orbit" });
  },
  takeAim(): Aim | null {
    const out = aim;
    aim = null;
    return out;
  },
  /** Queue orbit input (drag, wheel, pinch, keys); enters orbit mode. */
  input(i: Partial<OrbitInput>) {
    if (!snapshot.enabled) return;
    pending = {
      dYaw: pending.dYaw + (i.dYaw ?? 0),
      dPitch: pending.dPitch + (i.dPitch ?? 0),
      zoom: pending.zoom * (i.zoom ?? 1),
    };
    set({ mode: "orbit", touched: true });
  },
  /** The rig takes the queued input once per frame. */
  take(): OrbitInput {
    const out = pending;
    pending = { dYaw: 0, dPitch: 0, zoom: 1 };
    return out;
  },
  /** "Back to the building": a guided return to the overview. */
  reset() {
    if (snapshot.mode === "overview") return;
    set({ mode: "returning" });
  },
  /** Written by the rig when the camera is home again. */
  arrived() {
    pending = { dYaw: 0, dPitch: 0, zoom: 1 };
    set({ mode: "overview" });
  },
};
