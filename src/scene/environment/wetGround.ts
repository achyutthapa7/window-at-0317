import {
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from "three";
import { createSkyMaterial } from "./skyMaterial";

/** Prefiltered night-sky environment (once), used only by the wet ground. */
export function skyEnvironment(gl: WebGLRenderer): Texture {
  const scene = new Scene();
  const material = createSkyMaterial();
  material.uniforms.uClouds!.value = 0;
  scene.add(new Mesh(new SphereGeometry(50, 32, 16), material));
  const pmrem = new PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0, 0.1, 100);
  pmrem.dispose();
  material.dispose();
  return target.texture;
}

/**
 * Damp asphalt and pavement after rain (spec §6, §9): a noise mask of wet patches
 * drops roughness from ~0.8 to ~0.12, so the patches pick up the sky glow. Lit-window
 * reflections in puddles (high tier) need a reflection pass and are not done here.
 */
export function wetten(root: Object3D, envMap: Texture) {
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !/^BLD_(Road|Pavement)$/.test(o.name)) return;
    const material = o.material as MeshStandardMaterial;
    if (material.userData.wet) return;
    material.userData.wet = true;
    material.envMap = envMap;
    material.envMapIntensity = 0.9;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWetPos;")
        .replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nvWetPos = (modelMatrix * vec4(transformed, 1.0)).xyz;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vWetPos;\n${WET_NOISE}`)
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, wetMask(vWetPos.xz));",
        );
    };
    material.needsUpdate = true;
  });
}

const WET_NOISE = /* glsl */ `
  float wetHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
  float wetNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(wetHash(i), wetHash(i + vec2(1, 0)), u.x), mix(wetHash(i + vec2(0, 1)), wetHash(i + vec2(1, 1)), u.x), u.y);
  }
  float wetMask(vec2 p) {
    float n = wetNoise(p * 0.35) * 0.65 + wetNoise(p * 1.3) * 0.35;
    return smoothstep(0.5, 0.62, n);
  }
`;
