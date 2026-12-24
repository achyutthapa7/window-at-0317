"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import {
  Box3,
  Color,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  type PointLight,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { visit } from "@/scene/interaction/visit";
import { kelvinToLinear } from "@/scene/materials/kelvin";

type Props = { scene: Object3D };
const WARM = new Color(...kelvinToLinear(2700));
const stateOf = () => roomWorld.get().states;

/**
 * Room interaction (CP40): taps and hover are raycast against the nodes the DOM says
 * can be noticed; the hit is reported by node name only. Node states from the world
 * are applied here: a node "on" glows warm and gets one practical light (07 §10: at
 * most a key and a practical per room).
 */
export function RoomInteraction({ scene }: Props) {
  const camera = useThree((s) => s.camera);
  const ray = useMemo(() => new Raycaster(), []);
  const ndc = useMemo(() => new Vector2(), []);
  const states = useSyncExternalStore(roomWorld.subscribe, stateOf, stateOf);
  const light = useRef<PointLight>(null);

  useLayoutEffect(() => {
    let lit: Object3D | null = null;
    scene.traverse((o) => {
      if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return;
      const on = states[o.name] === "on";
      const m = o.material;
      m.userData.offEmissive ??= m.emissive.getHex();
      m.userData.offIntensity ??= m.emissiveIntensity;
      if (on) {
        m.emissive.copy(WARM);
        m.emissiveIntensity = 0.35;
        lit ??= o;
      } else {
        m.emissive.setHex(m.userData.offEmissive as number);
        m.emissiveIntensity = m.userData.offIntensity as number;
      }
    });
    const l = light.current;
    if (!l) return;
    l.intensity = lit ? 0.6 : 0;
    if (lit) {
      const c = new Box3().setFromObject(lit as Object3D).getCenter(new Vector3());
      l.position.copy(l.parent ? l.parent.worldToLocal(c) : c);
    }
  }, [scene, states]);

  const pick = (p: { x: number; y: number }): string | null => {
    const nodes = roomWorld.get().pickable;
    if (nodes.length === 0) return null;
    ray.setFromCamera(ndc.set(p.x, p.y), camera);
    for (const hit of ray.intersectObject(scene, true)) {
      let o: Object3D | null = hit.object;
      while (o && !nodes.includes(o.name)) o = o.parent;
      if (o) return o.name;
      // The first solid surface hides everything behind it; glass does not.
      if (!/Glass/.test(hit.object.name)) return null;
    }
    return null;
  };

  useFrame(() => {
    if (visit.get().phase !== "inside") return;
    const tap = roomWorld.takeTap();
    if (tap) {
      const node = pick(tap);
      if (node) roomWorld.picked(node);
    }
    const p = roomWorld.pointer();
    roomWorld.hover(p ? pick(p) : null);
  });
  return <pointLight ref={light} color={WARM} intensity={0} distance={3.5} decay={2} />;
}
