"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { type Object3D, type PointLight, Raycaster, Vector2, Vector3 } from "three";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { visit } from "@/scene/interaction/visit";
import { prepareSpinners, stepSpinners } from "@/scene/life/spinners";
import {
  applyAppear,
  applyGlow,
  applyHover,
  moversIn,
  ownBounds,
  stepMovers,
  WARM,
} from "./nodeStates";

type Props = { scene: Object3D; still: boolean };
const stateOf = () => roomWorld.get().states;
const hoveredOf = () => roomWorld.get().hovered;

/**
 * Room interaction (CP40–CP41): taps and hover are raycast against the nodes the DOM
 * says can be noticed; the hit is reported by node name only. Node states from the
 * world are applied here (nodeStates.ts): "on" glows and lights, "open" slides a
 * part (eased, or snapped with reduced motion), "shown" draws a mark.
 */
export function RoomInteraction({ scene, still }: Props) {
  const camera = useThree((s) => s.camera);
  const ray = useMemo(() => new Raycaster(), []);
  const ndc = useMemo(() => new Vector2(), []);
  const states = useSyncExternalStore(roomWorld.subscribe, stateOf, stateOf);
  const hovered = useSyncExternalStore(roomWorld.subscribe, hoveredOf, hoveredOf);
  const light = useRef<PointLight>(null);
  const movers = useMemo(() => moversIn(scene), [scene]);
  // CP45: turning parts (the fan, the clock's second hand); still under reduced motion.
  const spinners = useMemo(() => prepareSpinners(scene), [scene]);

  // A fresh room starts in its state's pose, never easing in from the bake's.
  useLayoutEffect(() => stepMovers(movers, roomWorld.get().states, 0, true), [movers]);
  useLayoutEffect(() => {
    applyAppear(scene, states);
    const lit = applyGlow(scene, states);
    applyHover(scene, hovered, states);
    const l = light.current;
    if (!l) return;
    l.intensity = lit ? lit.intensity : 0;
    if (lit) {
      const c = ownBounds(lit.node).getCenter(new Vector3());
      l.position.copy(l.parent ? l.parent.worldToLocal(c) : c);
    }
  }, [scene, states, hovered]);

  const pick = (p: { x: number; y: number }): string | null => {
    const nodes = roomWorld.get().pickable;
    if (nodes.length === 0) return null;
    ray.setFromCamera(ndc.set(p.x, p.y), camera);
    for (const hit of ray.intersectObject(scene, true)) {
      if (!hit.object.visible) continue; // a mark not shown yet (CP43)
      let o: Object3D | null = hit.object;
      while (o && !nodes.includes(o.name)) o = o.parent;
      if (o) return o.name;
      // The first solid surface hides everything behind it; glass does not.
      if (!/Glass/.test(hit.object.name)) return null;
    }
    return null;
  };

  const centre = useMemo(() => new Vector3(), []);
  useFrame(({ clock }, dt) => {
    if (visit.get().phase !== "inside") return;
    // CP51: where the open thing is, for the room camera to lean toward (it may move).
    const focused = roomWorld.get().focused;
    const node = focused ? scene.getObjectByName(focused) : undefined;
    if (node) ownBounds(node).getCenter(centre);
    roomWorld.setFocusAt(node ? [centre.x, centre.y, centre.z] : null);
    stepMovers(movers, roomWorld.get().states, Math.min(dt, 0.1), still);
    if (!still) stepSpinners(spinners, clock.elapsedTime);
    const tap = roomWorld.takeTap();
    if (tap) {
      const node = pick(tap);
      if (node) roomWorld.picked(node, tap);
    }
    const p = roomWorld.pointer();
    roomWorld.hover(p ? pick(p) : null);
  });
  return <pointLight ref={light} color={WARM} intensity={0} distance={3.5} decay={2} />;
}
