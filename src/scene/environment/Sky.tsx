"use client";

import { BackSide, Color } from "three";

/**
 * Night sky (spec §7): gradient top #070B14 → horizon #1A2333, a restrained warm-grey
 * city glow #3A2E24 just above the horizon, near-black ground below. No stars, moon
 * or particles. Rendered as a large back-faced sphere that ignores fog and lights.
 */
const uniforms = {
  top: { value: new Color("#070B14") },
  horizon: { value: new Color("#1A2333") },
  glow: { value: new Color("#3A2E24") },
  ground: { value: new Color("#08090B") },
};

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 top; uniform vec3 horizon; uniform vec3 glow; uniform vec3 ground;
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 sky = mix(horizon, top, smoothstep(0.0, 0.45, h));
    sky = mix(sky, glow, exp(-max(h, 0.0) * 28.0) * 0.55);
    vec3 col = h < 0.0 ? mix(glow * 0.35, ground, smoothstep(0.0, 0.05, -h)) : sky;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function Sky() {
  return (
    <mesh position={[16, 0, -6]} renderOrder={-1}>
      <sphereGeometry args={[450, 32, 16]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
}
