import type { RoomId } from "@content/world/stage";
import type { WindowRole } from "@content/world/windows";

/**
 * The building's entrances (CP50): a room's window, or a shared space's door, that a
 * visitor can point at in the 3D building or in the DOM's room directory. Ids only
 * (the scene holds no text): the DOM names the room. A tiny external store, like
 * `highlight`. A pick is consumed by the shell, which changes the URL (the truth).
 */
/** CP58: any window under the pointer, with what it does (the registry's role). */
export type HoveredWindow = { slot: string; role: WindowRole; lit: boolean };
type Snapshot = {
  /** Under the pointer in the 3D building. */
  hovered: RoomId | null;
  /** Focused or hovered in the DOM directory: its window warms in the building. */
  pointed: RoomId | null;
  /** CP58: the window under the pointer, of any tier (a room's too). */
  window: HoveredWindow | null;
};
let snapshot: Snapshot = { hovered: null, pointed: null, window: null };
type Ndc = { x: number; y: number };
/** The page reads the pointer (the stage takes no pointer events, D66); the scene raycasts. */
let pointer: Ndc | null = null;
let tap: Ndc | null = null;
const listeners = new Set<() => void>();
const pickers = new Set<(room: RoomId) => void>();
const windowPickers = new Set<(w: HoveredWindow) => void>();

function set(next: Partial<Snapshot>) {
  const merged = { ...snapshot, ...next };
  if (
    merged.hovered === snapshot.hovered &&
    merged.pointed === snapshot.pointed &&
    merged.window?.slot === snapshot.window?.slot &&
    merged.window?.role.kind === snapshot.window?.role.kind
  )
    return;
  snapshot = merged;
  for (const fn of listeners) fn();
}

export const entrances = {
  server: (): Snapshot => ({ hovered: null, pointed: null, window: null }),
  /** CP58: the hovered window's centre in world space, for its glint (written per frame). */
  glint: null as readonly number[] | null,
  get: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  hover(room: RoomId | null) {
    set({ hovered: room });
  },
  /** CP58: the window under the pointer (null: none); a room's window also sets `hovered`. */
  hoverWindow(w: HoveredWindow | null) {
    set({ window: w, hovered: w?.role.kind === "room" ? w.role.room : null });
  },
  /** The DOM directory's focused or hovered room. */
  pointAt(room: RoomId | null) {
    set({ pointed: room });
  },
  /** Which entrance should look warm: the one under the pointer, else the DOM's. */
  lit: (): RoomId | null => snapshot.hovered ?? snapshot.pointed,
  /** The hovering pointer in NDC (null: off the stage or over a control). */
  point(p: Ndc | null) {
    pointer = p;
  },
  pointer: () => pointer,
  /** A click or tap on the stage that was not a drag; the scene consumes it per frame. */
  tap(p: Ndc) {
    tap = p;
  },
  takeTap(): Ndc | null {
    const out = tap;
    tap = null;
    return out;
  },
  /** A click on an entrance in the building. */
  pick(room: RoomId) {
    for (const fn of pickers) fn(room);
  },
  onPick(fn: (room: RoomId) => void) {
    pickers.add(fn);
    return () => {
      pickers.delete(fn);
    };
  },
  /** CP58: a click on a window that is not a room's (today's, the archive's, a glimpse). */
  pickWindow(w: HoveredWindow) {
    for (const fn of windowPickers) fn(w);
  },
  onPickWindow(fn: (w: HoveredWindow) => void) {
    windowPickers.add(fn);
    return () => {
      windowPickers.delete(fn);
    };
  },
};
