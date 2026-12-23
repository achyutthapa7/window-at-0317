"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, type PerspectiveCamera } from "three";
import { sequence } from "@/scene/interaction/sequence";
import { createOpening } from "@/scene/timelines/opening";
import {
  approachPath,
  currentShot,
  drift,
  parallaxDeg,
  type Pose,
  type SlotFrame,
  windowShot,
} from "./pose";
import { establishingFor, type Shot } from "./shots";

type Props = {
  /** The current slot (published by the building); null → the establishing shot. */
  slot: SlotFrame | null;
  /** Reduced motion: no drift, no parallax, no flight (cross-fade only). */
  still?: boolean;
  /** /lab only: a fixed camera. */
  override?: Shot;
};

/**
 * The only camera control (guide §7): authored shots, a Catmull-Rom approach driven
 * by the opening timeline, idle drift and clamped pointer parallax. There is no
 * free-fly or orbit input of any kind.
 */
export function CameraRig({ slot, still = false, override }: Props) {
  const size = useThree((s) => s.size);
  const pointer = useRef({ x: 0, y: 0 });
  const aspect = size.width / size.height;
  const path = useMemo(() => {
    if (override) return () => override;
    if (!slot) {
      const shot = establishingFor(aspect);
      return () => shot;
    }
    return approachPath(currentShot(slot, aspect), windowShot(slot, aspect));
  }, [override, slot, aspect]);

  useEffect(() => {
    const opening = createOpening(still);
    return opening.dispose;
  }, [still]);
  useEffect(() => {
    // Desktop-only parallax: fine pointers (mouse/trackpad), not touch.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame(({ camera, clock }) => {
    const pose = path(sequence.path);
    const calm = 1 - sequence.path; // no wobble at the window, where the reader takes over
    const d = drift(clock.elapsedTime, still || Boolean(override));
    const p = parallaxDeg(pointer.current, !still && !override && aspect >= 1);
    apply(camera as PerspectiveCamera, pose, size, {
      offset: d.offset.map((o) => o * calm) as [number, number, number],
      yaw: (d.yawDeg + p.yaw) * calm,
      pitch: p.pitch * calm,
    });
  });
  return null;
}

type Size = { width: number; height: number };
type Wobble = { offset: [number, number, number]; yaw: number; pitch: number };

function apply(camera: PerspectiveCamera, pose: Pose, size: Size, w: Wobble) {
  camera.position.set(
    pose.position[0] + w.offset[0],
    pose.position[1] + w.offset[1],
    pose.position[2] + w.offset[2],
  );
  camera.lookAt(...pose.target);
  camera.rotateY(MathUtils.degToRad(w.yaw));
  camera.rotateX(MathUtils.degToRad(w.pitch));
  camera.near = 0.3;
  camera.far = 3000; // sky dome at 1,500 m, farthest city layer at ~1,300 m
  if (camera.fov !== pose.fov || camera.view?.offsetY !== -pose.shift * size.height) {
    camera.fov = pose.fov;
    // Lens shift: raise the frame without pitching (verticals stay vertical).
    camera.setViewOffset(
      size.width,
      size.height,
      0,
      -pose.shift * size.height,
      size.width,
      size.height,
    );
    camera.updateProjectionMatrix();
  }
}
