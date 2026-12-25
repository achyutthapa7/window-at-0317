"use client";

import { useSyncExternalStore } from "react";
import { DISCOVERIES } from "@content/world/discoveries";
import { echoStates } from "@content/world/echoes";
import { derive, find, visit } from "@/world/discovery";
import { EMPTY, parseProgress, PROGRESS_KEY, serializeProgress } from "@/world/progress";
import type { Progress, PublicContext } from "@/world/types";

/**
 * The client side of the world (07 §5, CP40): progress on this device only
 * (`localStorage`, no server copy, no account), the public context the shell knows
 * (the released cycle date), and session-only toggles (the lamp switched off again).
 */
type Snapshot = {
  progress: Progress;
  context: PublicContext;
  /** Node states after effects and session toggles (scene input: ids only). */
  states: Readonly<Record<string, string>>;
  /** Spaces the clue chain has opened on this device (CP44: 307). */
  unlocked: ReadonlySet<string>;
};

const NO_CONTEXT: PublicContext = { cycleDate: null, released: false };
const SERVER: Snapshot = { progress: EMPTY, context: NO_CONTEXT, states: {}, unlocked: new Set() };
let snapshot: Snapshot = SERVER;
let loaded = false;
let toggled: Record<string, string> = {};
const listeners = new Set<() => void>();

function compute(progress: Progress, context: PublicContext): Snapshot {
  const derived = derive(DISCOVERIES, progress);
  // CP46: today's echoes (from the public cycle date only), under found effects.
  const states = { ...echoStates(DISCOVERIES, progress, context), ...derived.states, ...toggled };
  return { progress, context, states, unlocked: derived.unlocked };
}

function emit(next: Snapshot) {
  snapshot = next;
  for (const fn of listeners) fn();
}

function read(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(PROGRESS_KEY));
  } catch {
    return EMPTY; // storage disabled: the world still works for this visit
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  snapshot = compute(read(), snapshot.context);
  window.addEventListener("storage", (e) => {
    if (e.key === PROGRESS_KEY || e.key === null) emit(compute(read(), snapshot.context));
  });
}

function save(next: Progress) {
  if (next === snapshot.progress) return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, serializeProgress(next));
  } catch {
    // storage full or disabled: keep the progress for this visit only
  }
  emit(compute(next, snapshot.context));
}

export const world = {
  get: () => (load(), snapshot),
  server: () => SERVER,
  subscribe(fn: () => void) {
    load();
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  setContext(context: PublicContext) {
    const c = snapshot.context;
    if (c.cycleDate === context.cycleDate && c.released === context.released) return;
    emit(compute(snapshot.progress, context));
  },
  /** Notice a discovery (idempotent; unavailable or locked ids are ignored). */
  find(id: string) {
    save(find(id, Date.now(), DISCOVERIES, snapshot.progress, snapshot.context));
  },
  /** CP54: the visitor is in this space (the first visit is kept, on this device). */
  visit(space: string) {
    save(visit(space, Date.now(), snapshot.progress));
  },
  /** A toggle pressed again: flip its node for this visit only (not progress). */
  toggle(node: string, on: string, off = "off") {
    toggled = { ...toggled, [node]: snapshot.states[node] === on ? off : on };
    emit(compute(snapshot.progress, snapshot.context));
  },
};

export const useWorld = () => useSyncExternalStore(world.subscribe, world.get, world.server);
