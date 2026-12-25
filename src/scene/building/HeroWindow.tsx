"use client";

import { useFrame } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Group, Object3D, PointLight, ShaderMaterial } from "three";
import { kelvinToLinear } from "@/scene/materials/kelvin";
import { createSpillCard } from "@/scene/materials/heroMaterials";
import {
  approach,
  curtainBreath,
  type HeroChannels,
  type HeroLightState,
  TARGETS,
  targetFor,
} from "@/scene/materials/windowLight";
import { applyChannels, type HeroRig } from "./heroSetup";
import { HeroRoom } from "./HeroRoom";
import { readSlots } from "./windowSlots";
import { sequence } from "@/scene/interaction/sequence";
import { WindowPicking } from "@/scene/interaction/WindowPicking";

/** The opening (BUILDING_SPEC §4.1). */
const WIN_W = 1.5;
const WIN_H = 1.6;

type Props = {
  building: Object3D;
  slotId: string;
  light: HeroLightState;
  still?: boolean;
  /** Called once the hero is ready, so the instanced pane of this slot can hide. */
  onReady: (ready: boolean) => void;
};

const WARM = kelvinToLinear(2700);
/** The only dynamic light of the scene (guide §4), no shadows: inside the room, it
 * lights the reveals, sill and loggia but not the outer wall faces. */
const POINT_CANDELA = 0.35;

/** The current slot's physical window: hero room + rig + dynamic light + spill card. */
export function HeroWindow({ building, slotId, light, still = false, onReady }: Props) {
  const slot = useMemo(() => readSlots(building).find((s) => s.id === slotId), [building, slotId]);
  const group = useRef<Group>(null);
  const point = useRef<PointLight>(null);
  const [spill] = useState(createSpillCard);
  const [rig, setRig] = useState<HeroRig | null>(null);
  const channels = useRef<HeroChannels>(TARGETS.dormant);
  const [hover, setHover] = useState(false);
  const open = useSyncExternalStore(
    sequence.subscribe,
    () => sequence.get().heroOpen,
    () => false,
  );

  useLayoutEffect(() => placeAt(group.current, slot?.matrix.elements), [slot]);
  useLayoutEffect(() => onReady(rig !== null), [rig, onReady]);
  useFrame(({ clock }, dt) => {
    const base = targetFor(open ? "open" : light, clock.elapsedTime, still);
    // Beat 1 (guide §8): hover/select warms the window by about 10%.
    const target =
      hover && !open ? { ...base, room: base.room * 1.1, lamp: base.lamp * 1.1 } : base;
    channels.current = approach(channels.current, target, Math.min(dt, 0.1), still ? 0 : 0.6);
    // CP58: the featured window's curtains breathe a little (still with reduced motion).
    const c = channels.current;
    if (rig)
      applyChannels(rig, { ...c, curtain: curtainBreath(c.curtain, clock.elapsedTime, still) });
    drive(point.current, spill, channels.current);
  });

  if (!slot) return null;
  return (
    <group ref={group} matrixAutoUpdate={false}>
      <Suspense fallback={null}>
        <HeroRoom frame={slot.frame} onRig={setRig} />
      </Suspense>
      <pointLight
        ref={point}
        position={[-0.6, -0.2, -1.3]}
        color={WARM}
        distance={7}
        decay={2}
        intensity={0}
      />
      <WindowPicking width={WIN_W} height={WIN_H} onHover={setHover} />
      <mesh position={[0, -0.7, 0.33]} material={spill} renderOrder={3}>
        <planeGeometry args={[3.2, 3.4]} />
      </mesh>
    </group>
  );
}

function placeAt(group: Group | null, elements: number[] | undefined) {
  if (!group || !elements) return;
  group.matrix.fromArray(elements);
  group.matrixWorldNeedsUpdate = true;
}

function drive(point: PointLight | null, spill: ShaderMaterial, c: HeroChannels) {
  if (point) point.intensity = POINT_CANDELA * c.lamp;
  spill.uniforms.uIntensity!.value = c.spill;
}
