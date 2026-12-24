"use client";

import { useEffect, useRef } from "react";
import { explore, type Aim } from "@/scene/interaction/explore";
import { visit } from "@/scene/interaction/visit";
import { sequence } from "@/scene/interaction/sequence";
import {
  applyInput,
  clampIntent,
  clampOrbit,
  damp,
  dampOrbit,
  ORBIT,
  orbitFrom,
  positionFor,
  type Orbit,
} from "./orbitMath";
import type { Pose } from "./pose";

/** `entry`: the authored pose minus the first orbit pose, faded out as the orbit takes over. */
type State = { goal: Orbit | null; cur: Orbit | null; w: number; entry: Pose | null };

/**
 * The bounded orbit (07 §2, D66). Input (queued in `explore` by the DOM layer, since
 * the stage is aria-hidden and takes no pointer events) goes to a clamped goal; the shown orbit damps
 * towards it and is clamped again every frame, so the camera never enters geometry.
 * The authored pose (overview, approach) blends in and out by weight; the return home
 * flies in orbit space (around the building, never through it).
 */
export function useOrbit(enabled: boolean, still: boolean) {
  const state = useRef<State>({ goal: null, cur: null, w: 0, entry: null });
  const waiting = useRef<(() => void) | null>(null);
  const aiming = useRef<Aim | null>(null);

  // Leaving the exterior (route) or selecting a window first flies home.
  useEffect(() => {
    // A room visit (CP39) owns the camera: it aims the orbit itself.
    if (!enabled && !visit.get().wanted) explore.reset();
  }, [enabled]);
  useEffect(() => {
    sequence.setGate((go) => {
      if (explore.get().mode === "overview") return go();
      waiting.current = go;
      explore.reset();
    });
    return () => sequence.setGate(null);
  }, []);

  /** Per frame: blend the authored pose with the orbit. `calm` scales idle wobble. */
  return (base: Pose, dt: number, aspect: number): { pose: Pose; calm: number } => {
    const s = state.current;
    const mode = explore.get().mode;
    if (mode === "orbit") {
      if (!s.cur || !s.goal) {
        s.cur = s.goal = orbitFrom(base.position);
        s.entry = diff(base, poseFor(s.cur, aspect));
      }
      const i = explore.take();
      s.goal = applyInput(s.goal, i);
      const next = explore.takeAim();
      if (next) {
        aiming.current = next;
        s.goal = clampIntent({ ...next.orbit, yaw: nearestYaw(next.orbit.yaw, s.cur.yaw) });
      }
      const a = aiming.current;
      if (a && s.w > 0.98 && close(s.cur, clampOrbit(s.goal))) {
        aiming.current = null;
        a.done();
      }
      s.w = still ? 1 : damp(s.w, 1, 6, dt);
    } else if (s.cur) {
      const home = orbitFrom(base.position);
      home.yaw = nearestYaw(home.yaw, s.cur.yaw);
      s.goal = home;
      const near = Math.abs(s.cur.yaw - home.yaw) < 2 && Math.abs(s.cur.radius - home.radius) < 2;
      if (still || near) s.w = still ? 0 : damp(s.w, 0, 5, dt);
      if (s.w < 0.01) {
        state.current = { goal: null, cur: null, w: 0, entry: null };
        explore.arrived();
        const go = waiting.current;
        waiting.current = null;
        go?.();
        return { pose: base, calm: 1 };
      }
    }
    if (!s.cur || !s.goal) return { pose: base, calm: 1 };
    const lambda = mode === "orbit" ? 8 : 3; // the return is a slower, guided flight
    const target = clampOrbit(s.goal);
    s.cur = still ? target : clampOrbit(dampOrbit(s.cur, target, dt, lambda));
    const orbitPose = poseFor(s.cur, aspect);
    // Entering: a fixed small offset fades out, so a fast drag never blends across the
    // building. Returning: cur is already next to home, so a plain blend is safe.
    const pose =
      mode === "orbit" && s.entry ? add(orbitPose, s.entry, 1 - s.w) : blend(base, orbitPose, s.w);
    return { pose, calm: 1 - s.w };
  };
}

function close(a: Orbit, b: Orbit): boolean {
  return (
    Math.abs(a.yaw - b.yaw) < 1 &&
    Math.abs(a.pitch - b.pitch) < 1 &&
    Math.abs(a.radius - b.radius) < 0.5
  );
}

/** The equivalent of `yaw` closest to `ref`, so the return takes the short way round. */
export function nearestYaw(yaw: number, ref: number): number {
  return yaw + 360 * Math.round((ref - yaw) / 360);
}

export function poseFor(o: Orbit, aspect: number): Pose {
  return {
    position: [...positionFor(o)],
    target: [...ORBIT.target],
    fov: aspect < 1 ? 54 : 44,
    shift: 0,
  };
}

const v3 = (f: (i: number) => number) => [f(0), f(1), f(2)] as [number, number, number];

function diff(a: Pose, b: Pose): Pose {
  return {
    position: v3((i) => a.position[i]! - b.position[i]!),
    target: v3((i) => a.target[i]! - b.target[i]!),
    fov: a.fov - b.fov,
    shift: a.shift - b.shift,
  };
}

function add(a: Pose, d: Pose, k: number): Pose {
  return {
    position: v3((i) => a.position[i]! + d.position[i]! * k),
    target: v3((i) => a.target[i]! + d.target[i]! * k),
    fov: a.fov + d.fov * k,
    shift: a.shift + d.shift * k,
  };
}

function blend(a: Pose, b: Pose, w: number): Pose {
  const l = (x: number, y: number) => x + (y - x) * w;
  const v = (x: readonly number[], y: readonly number[]) =>
    [l(x[0]!, y[0]!), l(x[1]!, y[1]!), l(x[2]!, y[2]!)] as [number, number, number];
  return {
    position: v(a.position, b.position),
    target: v(a.target, b.target),
    fov: l(a.fov, b.fov),
    shift: l(a.shift, b.shift),
  };
}
