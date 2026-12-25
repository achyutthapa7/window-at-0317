"use client";

import { useSyncExternalStore } from "react";
import { visit } from "@/scene/interaction/visit";

const insideOf = () => {
  const v = visit.get();
  return v.phase === "inside" && v.wanted === v.room ? v.room : null;
};

/**
 * CP50 (the real-rooms brief §12): true while the 3D room `room` is shown. The room's
 * text then steps back (the description and "Things here" fold behind buttons), so
 * the room keeps the frame; in simple view and without WebGL everything stays open.
 */
export function useInRoom(room: string): boolean {
  return useSyncExternalStore(visit.subscribe, insideOf, () => null) === room;
}
