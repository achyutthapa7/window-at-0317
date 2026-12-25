"use client";

import { useEffect } from "react";
import type { Object3D } from "three";
import { createGlimpseDirector } from "@/scene/timelines/glimpse";
import { slotFrame } from "./windowSlots";

type Props = { building: Object3D; still: boolean };

/** CP58: runs glimpses (tier B) while the live building is mounted; renders nothing. */
export function GlimpseDirector({ building, still }: Props) {
  useEffect(() => {
    const d = createGlimpseDirector(still, (slot) => slotFrame(building, slot));
    return d.dispose;
  }, [building, still]);
  return null;
}
