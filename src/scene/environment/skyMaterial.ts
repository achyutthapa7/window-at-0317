import { BackSide, Color, ShaderMaterial } from "three";

/**
 * Night sky (spec §7): gradient top #070B14 → horizon #1A2333, a restrained warm-grey
 * city glow #3A2E24 above the horizon, near-black ground. Slow, dim clouds lit faintly
 * from below by the city glow (guide §3); no stars, moon or particles.
 */
const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 top; uniform vec3 horizon; uniform vec3 glow; uniform vec3 ground;
  uniform float uTime; uniform float uClouds;
  varying vec3 vDir;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  void main() {
    float h = vDir.y;
    vec3 sky = mix(horizon, top, smoothstep(0.0, 0.45, h));
    sky = mix(sky, glow, exp(-max(h, 0.0) * 28.0) * 0.55);
    if (h > 0.0 && uClouds > 0.0) {
      // Project onto a cloud deck; drift about 1 m/s at 1 km (barely perceptible).
      vec2 deck = vDir.xz / (h + 0.08) * 1.6 + vec2(uTime * 0.0012, uTime * 0.0004);
      float c = smoothstep(0.48, 0.85, fbm(deck));
      vec3 lit = mix(horizon * 1.25, glow * 0.9, exp(-h * 6.0)); // underlit by the city
      sky = mix(sky, lit, c * 0.55 * smoothstep(0.0, 0.08, h) * uClouds);
    }
    vec3 col = h < 0.0 ? mix(glow * 0.35, ground, smoothstep(0.0, 0.05, -h)) : sky;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSkyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new Color("#070B14") },
      horizon: { value: new Color("#1A2333") },
      glow: { value: new Color("#3A2E24") },
      ground: { value: new Color("#08090B") },
      uTime: { value: 0 },
      uClouds: { value: 1 },
    },
    vertexShader,
    fragmentShader,
  });
}

export function setSkyTime(material: ShaderMaterial, seconds: number, clouds: boolean) {
  material.uniforms.uTime!.value = seconds;
  material.uniforms.uClouds!.value = clouds ? 1 : 0;
}
