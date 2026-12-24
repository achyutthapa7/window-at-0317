"use client";

import { useSyncExternalStore } from "react";

/**
 * Simple view (CP14, 02 §5): a visitor's choice to skip the 3D building and keep the
 * static poster. Stored on this device only; never sent anywhere.
 */
export const SIMPLE_KEY = "w0317.simple";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(SIMPLE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSimple(on: boolean) {
  try {
    if (on) localStorage.setItem(SIMPLE_KEY, "1");
    else localStorage.removeItem(SIMPLE_KEY);
  } catch {
    // Private mode or storage disabled: the choice lasts for this page only.
  }
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

/** null until hydrated (the server cannot know), then the stored choice. */
export function useSimpleMode(): boolean | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
