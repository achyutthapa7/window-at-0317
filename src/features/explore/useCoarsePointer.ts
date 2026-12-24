"use client";

import { useSyncExternalStore } from "react";

const COARSE = "(pointer: coarse)";
const onPointerType = (fn: () => void) => {
  const q = window.matchMedia(COARSE);
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
};

/** A touch screen is the main pointer: hints say "tap" and "drag" (07 §9). */
export const useCoarsePointer = () =>
  useSyncExternalStore(
    onPointerType,
    () => window.matchMedia(COARSE).matches,
    () => false,
  );
