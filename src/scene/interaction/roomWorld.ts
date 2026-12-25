/**
 * The bridge between the room scene and the DOM's world (CP40). Ids only cross it,
 * never text (CLAUDE.md boundaries): the DOM publishes node states and which nodes
 * can be noticed; the scene reports taps and the hovered node by name.
 */
type Snapshot = {
  states: Readonly<Record<string, string>>;
  pickable: readonly string[];
  hovered: string | null;
  /** CP51: the node of the thing whose panel is open (the camera leans toward it). */
  focused: string | null;
};
type Pointer = { x: number; y: number }; // normalised device coordinates

let snapshot: Snapshot = { states: {}, pickable: [], hovered: null, focused: null };
/** CP51: the focused node's centre in world space, set by the scene (RoomInteraction). */
let focusAt: [number, number, number] | null = null;
const listeners = new Set<() => void>();
const pickListeners = new Set<(node: string, at?: Pointer) => void>();
let pendingTap: Pointer | null = null;
let pointer: Pointer | null = null;

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  for (const fn of listeners) fn();
}

export const roomWorld = {
  get: () => snapshot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  /** DOM → scene. */
  publish(states: Readonly<Record<string, string>>, pickable: readonly string[]) {
    set({ states, pickable });
  },
  /** DOM → scene: the open thing's node, or null when its panel closes. */
  focus(node: string | null) {
    if (node !== snapshot.focused) set({ focused: node });
  },
  /** Scene ↔ scene: where the focused node is (the room camera reads it). */
  setFocusAt(p: [number, number, number] | null) {
    focusAt = p;
  },
  focusAt: () => focusAt,
  /** DOM → scene: a tap (not a drag) and the pointer position, in NDC. */
  tap(p: Pointer) {
    pendingTap = p;
  },
  point(p: Pointer | null) {
    pointer = p;
  },
  /** Scene: consumed once per frame. */
  takeTap() {
    const t = pendingTap;
    pendingTap = null;
    return t;
  },
  pointer: () => pointer,
  /** Scene → DOM: what was picked, and where on screen (CP64: a sound pans toward it). */
  picked(node: string, at?: Pointer) {
    for (const fn of pickListeners) fn(node, at);
  },
  hover(node: string | null) {
    if (node !== snapshot.hovered) set({ hovered: node });
  },
  onPick(fn: (node: string, at?: Pointer) => void) {
    pickListeners.add(fn);
    return () => {
      pickListeners.delete(fn);
    };
  },
};
