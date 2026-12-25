"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { MathUtils, type PerspectiveCamera } from "three";
import { sequence } from "@/scene/interaction/sequence";
import { createOpening } from "@/scene/timelines/opening";
import {
  approachPath,
  coverView,
  currentShot,
  drift,
  parallaxDeg,
  posterAspectFor,
  type Pose,
  type SlotFrame,
  windowShot,
} from "./pose";
import { establishingFor, type Shot } from "./shots";
import { aimFor } from "./orbitMath";
import { poseFor, useOrbit } from "./useOrbit";
import { visit } from "@/scene/interaction/visit";
import { glimpse } from "@/scene/interaction/glimpse";
import { entryPose, isWindowVisit, OUTSIDE, throughPath } from "@/scene/interaction/flyThrough";
import { roomFov } from "./standpointMath";
import type { VisitRoom } from "@content/world/stage";

type Props = {
  /** The current slot (published by the building); null → the establishing shot. */
  slot: SlotFrame | null;
  /** Reduced motion: no drift, no parallax, no flight (cross-fade only). */
  still?: boolean;
  /** /lab only: a fixed camera. */
  override?: Shot;
  /**
   * False while the poster is still showing (CP11): hold the poster's establishing
   * shot. True: ease to the `current` shot (instant with reduced motion).
   */
  settled?: boolean;
  /** The `archive-wide` shot (CP20): ease back to the whole building. */
  wide?: boolean;
  /** CP38: the bounded orbit is available (the exterior route, scene idle). */
  explore?: boolean;
  /** CP39: the visited room's window (the approach flight's end). */
  roomFrame?: SlotFrame | null;
  /** CP50: the visited room and its window's world matrix (the fly-through's end). */
  room?: VisitRoom | null;
  roomMatrix?: number[] | null;
};

/**
 * The camera (guide §7, 07 §2): authored shots, a Catmull-Rom approach driven by the
 * opening timeline, idle drift, clamped pointer parallax, and (CP38) the bounded
 * orbit blended over them. There is no free-fly.
 */
export function CameraRig({
  slot,
  still = false,
  override,
  settled = true,
  wide = false,
  explore = false,
  roomFrame = null,
  room = null,
  roomMatrix = null,
}: Props) {
  const size = useThree((s) => s.size);
  const pointer = useRef({ x: 0, y: 0 });
  const aspect = size.width / size.height;
  const settle = useRef({ t: settled ? 1 : 0 });
  const orbit = useOrbit(explore && !override, still);
  // CP39: from the orbit pose facing the room's window to just outside its glass.
  // CP50: an apartment's flight goes on through the opening to the room's entry.
  const flight = useMemo(() => {
    if (!roomFrame) return null;
    const outside = windowShot(roomFrame, aspect);
    const approach = approachPath(poseFor(aimFor(roomFrame), aspect), outside);
    if (!room || !roomMatrix || !isWindowVisit(room)) return approach;
    const entry = entryPose(room, roomMatrix, roomFov(aspect));
    return throughPath(outside, approach, entry, roomMatrix);
  }, [roomFrame, aspect, room, roomMatrix]);
  const path = useMemo(() => {
    if (override) return () => override;
    const establishing = establishingFor(aspect);
    if (!slot) return () => establishing;
    const approach = approachPath(currentShot(slot, aspect), windowShot(slot, aspect));
    const arrive = approachPath(establishing, currentShot(slot, aspect));
    // Before the approach (path 0), the home pose is `settle` of the way from the
    // poster's establishing shot to `current`.
    return (t: number) => (t > 0 || settle.current.t >= 1 ? approach(t) : arrive(settle.current.t));
  }, [override, slot, aspect]);
  // CP58: a glimpse flies the room's approach to the glass of its window, and back.
  const glimpsePath = useRef<{ frame: SlotFrame; aspect: number; at: (t: number) => Pose } | null>(
    null,
  );
  const glimpseAt = (): ((t: number) => Pose) | null => {
    const frame = glimpse.frame;
    if (!frame) return null;
    const cached = glimpsePath.current;
    if (cached?.frame === frame && cached.aspect === aspect) return cached.at;
    const at = approachPath(poseFor(aimFor(frame), aspect), windowShot(frame, aspect));
    glimpsePath.current = { frame, aspect, at };
    return at;
  };
  useEffect(() => {
    if (!settled) return;
    const tween = gsap.to(settle.current, {
      t: wide ? 0 : 1,
      duration: still ? 0 : 2.4,
      ease: "power2.inOut",
    });
    return () => {
      tween.kill();
    };
  }, [settled, still, wide]);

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

  useFrame(({ camera, clock }, dt) => {
    const v = visit.get();
    if (v.phase === "inside") return; // the room camera drives (RoomCamera)
    const blended = orbit(path(sequence.path), Math.min(dt, 0.5), aspect);
    const flying = visit.flying && flight !== null;
    const t = v.phase === "leaving" ? 1 - visit.flight : visit.flight;
    const glance = !flying && glimpse.flying ? glimpseAt() : null;
    const pose = flying ? flight(t) : glance ? glance(glimpse.flight) : blended.pose;
    if (flying || glance) blended.calm = 0;
    // No wobble at the window (the reader takes over), nor before settling: the first
    // frames must match the still poster exactly (CP11).
    const calm = (1 - sequence.path) * settle.current.t * blended.calm;
    const d = drift(clock.elapsedTime, still || Boolean(override));
    const p = parallaxDeg(pointer.current, !still && !override && aspect >= 1);
    // CP50: close to the glass and inside, the near plane must not cut the room.
    const near = flying && room && isWindowVisit(room) && t > OUTSIDE * 0.75 ? 0.05 : 0.3;
    apply(camera as PerspectiveCamera, pose, size, near, {
      offset: d.offset.map((o) => o * calm) as [number, number, number],
      yaw: (d.yawDeg + p.yaw) * calm,
      pitch: p.pitch * calm,
    });
  });
  return null;
}

type Size = { width: number; height: number };
type Wobble = { offset: [number, number, number]; yaw: number; pitch: number };

function apply(camera: PerspectiveCamera, pose: Pose, size: Size, near: number, w: Wobble) {
  camera.position.set(
    pose.position[0] + w.offset[0],
    pose.position[1] + w.offset[1],
    pose.position[2] + w.offset[2],
  );
  camera.lookAt(...pose.target);
  camera.rotateY(MathUtils.degToRad(w.yaw));
  camera.rotateX(MathUtils.degToRad(w.pitch));
  if (camera.near !== near) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
  camera.far = 3000; // sky dome at 1,500 m, farthest city layer at ~1,300 m
  // Crop like the poster's object-fit: cover, so the cross-fade has no jump (CP11).
  const aspect = size.width / size.height;
  const view = coverView(pose.fov, pose.shift, aspect, posterAspectFor(aspect));
  const offsetY = -view.shift * size.height;
  if (camera.fov !== view.fov || camera.view?.offsetY !== offsetY) {
    camera.fov = view.fov;
    // Lens shift: raise the frame without pitching (verticals stay vertical).
    camera.setViewOffset(size.width, size.height, 0, offsetY, size.width, size.height);
    camera.updateProjectionMatrix();
  }
}
