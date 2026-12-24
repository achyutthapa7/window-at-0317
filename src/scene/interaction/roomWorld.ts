/**
 * The bridge between the room scene and the DOM's world (CP40). Ids only cross it,
 * never text (CLAUDE.md boundaries): the DOM publishes node states and which nodes
 * can be noticed; the scene reports taps and the hovered node by name.
 */
type Snapshot = {
  states: Readonly<Record<string, string>>;
  pickable: readonly string[];
  hovered: string | null;
};
type Pointer = { x: number; y: number }; // normalised device coordinates

let snapshot: Snapshot = { states: {}, pickable: [], hovered: null };
const listeners = new Set<() => void>();
const pickListeners = new Set<(node: string) => void>();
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
  /** Scene → DOM. */
  picked(node: string) {
    for (const fn of pickListeners) fn(node);
  },
  hover(node: string | null) {
    if (node !== snapshot.hovered) set({ hovered: node });
  },
  onPick(fn: (node: string) => void) {
    pickListeners.add(fn);
    return () => {
      pickListeners.delete(fn);
    };
  },
};
