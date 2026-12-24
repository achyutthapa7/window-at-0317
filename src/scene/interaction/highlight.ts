/**
 * The archived window a visitor is pointing at in the DOM twin (CP20): focus or
 * hover on an archive entry highlights its window in the building. A tiny external
 * store, like `sequence`, so no React context crosses into the scene.
 */
let slot: string | null = null;
const listeners = new Set<() => void>();

export const highlight = {
  get: () => slot,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  set(next: string | null) {
    if (next === slot) return;
    slot = next;
    for (const fn of listeners) fn();
  },
};
