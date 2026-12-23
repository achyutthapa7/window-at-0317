import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import { glassChunk } from "./glass";

/**
 * Hero glass: really transparent (the modelled room is behind it), with the same
 * Fresnel sky reflection as every other pane so it matches its neighbours.
 */
export function createHeroGlass(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: UniformsUtils.clone(UniformsLib.fog),
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos; varying vec3 vNormal;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorldPos = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos; varying vec3 vNormal;
      #include <fog_pars_fragment>
      ${glassChunk}
      void main() {
        vec3 toEye = normalize(cameraPosition - vWorldPos);
        vec3 n = normalize(vNormal);
        if (dot(n, toEye) < 0.0) n = -n;
        float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(n, toEye), 0.0, 1.0), 5.0);
        vec3 reflection = nightSky(reflect(-toEye, n));
        gl_FragColor = vec4(reflection + vec3(0.003, 0.005, 0.004), clamp(0.1 + fresnel, 0.0, 0.9));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Sheer curtain lit from inside by the lamp: brightness follows the room light. */
export function createCurtainMaterial(): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: new Color(0, 0, 0),
    transparent: true,
    opacity: 0.45,
    side: DoubleSide,
    depthWrite: false,
  });
}

/**
 * Facade spill card (guide §3): a soft additive warm glow on the wall just outside
 * the window, strongest at the sill. Cheap, no extra light; opacity follows the state.
 */
export function createSpillCard(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uIntensity: { value: 0 }, uColor: { value: new Color(1, 0.62, 0.32) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uIntensity; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        // Centred on the opening, falling off faster upward than downward (sill spill).
        vec2 p = (vUv - vec2(0.5, 0.56)) * vec2(1.0, vUv.y > 0.56 ? 1.6 : 0.9);
        float g = exp(-dot(p, p) * 9.0);
        gl_FragColor = vec4(uColor * g * uIntensity * 0.05, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
