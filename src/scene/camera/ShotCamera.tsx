"use client";

import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { PerspectiveCamera } from "three";
import { establishingFor, type Shot } from "./shots";

/** Fixed establishing camera with lens shift (CP03). The rig and timelines come in CP09. */
/** `override` (lab only) replaces the shot, e.g. for parallax checks. */
export function ShotCamera({ override }: { override?: Shot }) {
  const get = useThree((s) => s.get);
  const size = useThree((s) => s.size);

  useLayoutEffect(() => {
    // Three.js cameras are imperative objects owned by R3F, not React state.
    const camera = get().camera as PerspectiveCamera;
    const shot = override ?? establishingFor(size.width / size.height);
    camera.fov = shot.fov;
    camera.near = 0.5;
    camera.far = 3000; // sky dome at 1,500 m, farthest city layer at ~1,300 m
    camera.position.set(...shot.position);
    camera.lookAt(...shot.target);
    // Raise the frame by shift × height without pitching the camera.
    camera.setViewOffset(
      size.width,
      size.height,
      0,
      -shot.shift * size.height,
      size.width,
      size.height,
    );
    camera.updateProjectionMatrix();
  }, [get, size.width, size.height, override]);

  return null;
}
