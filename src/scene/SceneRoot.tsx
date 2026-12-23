"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { Building } from "./building/Building";
import { ShotCamera } from "./camera/ShotCamera";
import { StatsProbe } from "./debug/StatsProbe";

/**
 * The persistent WebGL root. CP03: building + a TEMPORARY neutral light rig so the
 * massing can be judged. Baked night lighting replaces it in CP05.
 * The canvas is decorative; all meaning lives in the DOM (aria-hidden by the stage).
 */
export function SceneRoot({ probe = false }: { probe?: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 44, near: 0.5, far: 600 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#1b2230"]} />
      <hemisphereLight args={["#ffffff", "#8a8680", 0.9]} />
      <directionalLight position={[60, 80, 70]} intensity={1.3} color="#ffffff" />
      <mesh rotation-x={-Math.PI / 2} position={[16, -0.01, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#55534f" roughness={1} />
      </mesh>
      <Suspense fallback={null}>
        <Building />
      </Suspense>
      <ShotCamera />
      {probe ? <StatsProbe /> : null}
    </Canvas>
  );
}
