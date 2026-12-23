"use client";

import { useFrame } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group, Object3D, PointLight, ShaderMaterial } from "three";
import { kelvinToLinear } from "@/scene/materials/kelvin";
import { createSpillCard } from "@/scene/materials/heroMaterials";
import {
  approach,
  type HeroChannels,
  type HeroLightState,
  TARGETS,
  targetFor,
} from "@/scene/materials/windowLight";
import { applyChannels, type HeroRig } from "./heroSetup";
import { HeroRoom } from "./HeroRoom";
import { readSlots } from "./windowSlots";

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

  useLayoutEffect(() => placeAt(group.current, slot?.matrix.elements), [slot]);
  useLayoutEffect(() => onReady(rig !== null), [rig, onReady]);
  useFrame(({ clock }, dt) => {
    const target = targetFor(light, clock.elapsedTime, still);
    channels.current = approach(channels.current, target, Math.min(dt, 0.1), still ? 0 : 0.6);
    if (rig) applyChannels(rig, channels.current);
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
        position={[-0.6, -0.2, -0.7]}
        color={WARM}
        distance={7}
        decay={2}
        intensity={0}
      />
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
