"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Matrix4, type PerspectiveCamera, Vector3 } from "three";
import { CUT_DISTANCE, ROOM_STAGES, type RoomId } from "@content/world/stage";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { visit } from "@/scene/interaction/visit";
import { inspectEye, inspectFov, mix, type Vec3 } from "./inspectPose";
import { damp } from "./orbitMath";
import { clampLook, clampZoom, type Look, roomFov, roomLift, viewFor } from "./standpointMath";

type Props = { id: RoomId; matrix: number[]; still: boolean };
type State = {
  eye: [number, number, number];
  base: Look;
  look: Look;
  goal: Look;
  at: number;
  /** CP51: 0 at the standpoint, 1 leaning in toward the open thing. */
  lean: number;
  /** The last thing leaned toward (kept while easing back out). */
  focus: Vec3 | null;
  /** CP51: the visitor's zoom (a factor on the field of view) and its goal. */
  zoom: number;
  zoomGoal: number;
};

/**
 * The room camera (07 §2 `room`, CP39): authored standpoints with look-around (yaw
 * ±70°, pitch ±35°), damped moves between standpoints, no walking and no free-fly.
 * A move longer than CUT_DISTANCE (the stairwell's third floor) cuts, so the glide
 * never passes through stair flights or floors (CP43).
 * Drives the camera only while inside; the exterior rig is idle meanwhile.
 * CP51: while a thing's panel is open the camera leans toward it and the view narrows
 * (inspectPose.ts), easing back when it closes; the visitor's look-around waits.
 */
export function RoomCamera({ id, matrix, still }: Props) {
  const size = useThree((s) => s.size);
  const world = useMemo(() => new Matrix4().fromArray(matrix), [matrix]);
  const stands = ROOM_STAGES[id].standpoints;
  const state = useRef<State | null>(null);
  const eye = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);

  useFrame(({ camera }, rawDt) => {
    const v = visit.get();
    if (v.phase !== "inside" || v.room !== id) {
      state.current = null;
      return;
    }
    const stand = stands[v.standpoint] ?? stands[0]!;
    const s = (state.current ??= {
      eye: [...stand.position],
      base: { yaw: stand.yaw, pitch: stand.pitch },
      look: { yaw: 0, pitch: 0 },
      goal: { yaw: 0, pitch: 0 },
      at: v.standpoint,
      lean: 0,
      focus: null,
      zoom: 1,
      zoomGoal: 1,
    });
    if (s.at !== v.standpoint) {
      s.at = v.standpoint;
      s.goal = { yaw: 0, pitch: 0 };
      s.zoomGoal = 1;
      if (Math.hypot(...s.eye.map((e, i) => e - stand.position[i]!)) > CUT_DISTANCE) {
        s.eye = [...stand.position];
        s.base = { yaw: stand.yaw, pitch: stand.pitch };
        s.look = { yaw: 0, pitch: 0 };
      }
    }
    const input = visit.takeLook();
    s.zoomGoal = clampZoom(s.zoomGoal * visit.takeZoom());
    s.goal = clampLook({ yaw: s.goal.yaw + input.dYaw, pitch: s.goal.pitch + input.dPitch });
    const dt = Math.min(rawDt, 0.5);
    const to = (cur: number, goal: number, lambda: number) =>
      still ? goal : damp(cur, goal, lambda, dt);
    s.eye = [0, 1, 2].map((i) => to(s.eye[i]!, stand.position[i]!, 3)) as State["eye"];
    // Base view turns the short way round to the new standpoint's heading.
    const yawGoal = stand.yaw + 360 * Math.round((s.base.yaw - stand.yaw) / 360);
    s.base = { yaw: to(s.base.yaw, yawGoal, 3), pitch: to(s.base.pitch, stand.pitch, 3) };
    s.look = { yaw: to(s.look.yaw, s.goal.yaw, 10), pitch: to(s.look.pitch, s.goal.pitch, 10) };
    s.zoom = to(s.zoom, s.zoomGoal, 8);
    const view = viewFor(s.eye, s.base, s.look);
    eye.set(...view.eye).applyMatrix4(world);
    target.set(...view.target).applyMatrix4(world);
    const focusAt = roomWorld.focusAt();
    if (focusAt) s.focus = focusAt;
    s.lean = to(s.lean, focusAt ? 1 : 0, 2.5);
    if (s.lean < 1e-3 && !focusAt) s.focus = null;
    if (s.focus && s.lean > 0) {
      const e: Vec3 = [eye.x, eye.y, eye.z];
      const t: Vec3 = [target.x, target.y, target.z];
      eye.set(...mix(e, inspectEye(e, s.focus), s.lean));
      target.set(...mix(t, s.focus, s.lean));
    }
    const cam = camera as PerspectiveCamera;
    cam.position.copy(eye);
    cam.lookAt(target);
    // CP47: portrait widens the view and lifts the room above the text (07 §9).
    const aspect = size.width / size.height;
    const fov = Math.round(inspectFov(roomFov(aspect) * s.zoom, s.lean) * 100) / 100;
    const lift = Math.round(roomLift(aspect) * size.height);
    const offset = cam.view?.enabled ? cam.view.offsetY : 0;
    if (
      cam.fov !== fov ||
      cam.near !== 0.05 ||
      offset !== lift ||
      (lift === 0 && cam.view?.enabled)
    ) {
      cam.fov = fov;
      cam.near = 0.05;
      if (lift > 0) cam.setViewOffset(size.width, size.height, 0, lift, size.width, size.height);
      else cam.clearViewOffset();
      cam.updateProjectionMatrix();
    }
  });
  return null;
}
