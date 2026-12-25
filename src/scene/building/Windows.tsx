"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Object3D } from "three";
import { ASSETS } from "@/scene/assets";
import { pickLife } from "@/scene/life/pick";
import { litAt } from "@/scene/life/schedule";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import {
  applyStates,
  createWindows,
  hideSlot,
  setWindowCool,
  setWindowHover,
  setWindowTime,
} from "./windowInstances";
import { entrances } from "@/scene/interaction/entrances";
import { readSlots, takeFrameKit } from "./windowSlots";
import type { SlotState } from "./slotStates";
import { useKtx2 } from "./useKtx2";

type Props = {
  building: Object3D;
  states: Readonly<Record<string, SlotState>>;
  /** Reduced motion: freezes TV flicker, the expectant breathing and every loop. */
  still?: boolean;
  /** The hero slot (CP50: and a visited room's window): pane and frame are hidden. */
  hidden?: readonly string[];
  /** CP45: curtains and silhouettes (high and medium tiers). */
  life?: boolean;
  /** CP19: how far a `cooling` window has dimmed toward archived (0 → 1). */
  cool?: number;
};

const NONE: readonly string[] = [];

/** Deterministic for the building (07 §7): the same windows for every visitor. */
const LIFE = pickLife(BUILDING_SLOTS);

/** Every window: interior-mapped glass (1 draw) + instanced frames (1 per variant). */
export function Windows({
  building,
  states,
  still = false,
  hidden = NONE,
  life = false,
  cool = 1,
}: Props) {
  const [atlasTexture] = useKtx2([ASSETS.interiors.url]);
  const set = useMemo(
    () =>
      createWindows(
        readSlots(building),
        { ...ASSETS.interiors, texture: atlasTexture! },
        takeFrameKit(building),
        LIFE,
      ),
    [building, atlasTexture],
  );
  // CP45: a few dark windows light up and go dark on a slow schedule, checked once a
  // second. Only where the world has nothing to say (no state, or "dark").
  const [lit, setLit] = useState<readonly string[]>(() => litAt(LIFE.switching, 0));
  const second = useRef(-1);
  // CP58: the pointed window's glint eases in and out (about a fifth of a second).
  const glint = useRef<{ at: readonly number[] | null; k: number }>({ at: null, k: 0 });
  const shown = useMemo(() => {
    if (lit.length === 0) return states;
    const next: Record<string, SlotState> = { ...states };
    for (const id of lit) if ((states[id] ?? "dark") === "dark") next[id] = "inhabited";
    return next;
  }, [states, lit]);
  useEffect(() => applyStates(set, shown), [set, shown]);
  const hiddenKey = hidden.join("|");
  useEffect(() => hideSlot(set, hiddenKey ? hiddenKey.split("|") : null), [set, hiddenKey]);
  useEffect(() => setWindowCool(set, cool), [set, cool]);
  useFrame(({ clock }, dt) => {
    const g = glint.current;
    const want = entrances.glint;
    if (want) g.at = want;
    g.k = still ? (want ? 1 : 0) : Math.max(0, Math.min(1, g.k + (want ? dt : -dt) * 5));
    setWindowHover(set, g.k > 0 ? g.at : null, g.k);
    const t = still ? 0 : clock.elapsedTime;
    setWindowTime(set, t, life);
    if (still || Math.floor(t) === second.current) return;
    second.current = Math.floor(t);
    const next = litAt(LIFE.switching, second.current);
    if (next.join() !== lit.join()) setLit(next);
  });
  return (
    <>
      <primitive object={set.glass} />
      <primitive object={set.doors} />
      {set.frames.map((f) => (
        <primitive key={f.name} object={f} />
      ))}
    </>
  );
}
