import { Color, type Material, Matrix4, type Mesh, ShaderMaterial } from "three";

/**
 * Rain on a room's window, seen from inside (07 §7, CP45; high tier only). The glass
 * keeps its faint tint (setupRoom's GLASS) and gains a few slow streaks: thin
 * vertical runs that slide down over 8–20 s, with a lighter bead at their head. No
 * particles. Reduced motion freezes the streaks where they are (time 0).
 */
const vertexShader = /* glsl */ `
  uniform mat4 uWindow; // world → window space (x across, y up, metres)
  varying vec3 vPos;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPos = (uWindow * world).xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTint;
  uniform float uOpacity;
  varying vec3 vPos;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    // Lanes 2.5 cm wide; about one in four carries a streak.
    float lane = floor(vPos.x / 0.025);
    float h = hash(lane * 1.7 + 3.1);
    float streak = 0.0;
    if (h > 0.74) {
      float speed = 0.06 + 0.1 * hash(lane + 9.0);       // metres per second
      float len = 0.25 + 0.5 * hash(lane + 4.0);
      float y = 1.2 - mod(uTime * speed + h * 7.0, 2.6);  // the head, falling
      float d = vPos.y - y;                                // above the head: the run
      float across = abs(fract(vPos.x / 0.025) - 0.5);
      float line = smoothstep(0.12, 0.0, across);
      float run = step(0.0, d) * smoothstep(len, 0.0, d);
      float bead = smoothstep(0.03, 0.0, length(vec2(across * 0.025, d)));
      streak = line * run * 0.5 + bead * 0.8;
    }
    float alpha = uOpacity + streak * 0.16;
    gl_FragColor = vec4(uTint + streak * 0.25, alpha);
  }
`;

/** A pane of room glass and the material it had before the rain. */
export type RainGlass = { mesh: Mesh; was: Material | Material[] | null };

/** Keeps the rain on every pane (setupRoom may have reset one). */
export function keepRain(panes: readonly RainGlass[], rain: ShaderMaterial) {
  for (const p of panes) {
    if (p.mesh.material === rain) continue;
    p.was = p.mesh.material;
    p.mesh.material = rain;
  }
}

/** Puts every pane's own material back. */
export function dropRain(panes: readonly RainGlass[]) {
  for (const p of panes) if (p.was) p.mesh.material = p.was;
}

/** Per frame: the window's frame (world → window space) and the time. */
export function setRain(material: ShaderMaterial, windowWorld: Matrix4, seconds: number) {
  (material.uniforms.uWindow!.value as Matrix4).copy(windowWorld).invert();
  material.uniforms.uTime!.value = seconds;
}

export function createRainGlass(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new Color(0x9fb0c0) },
      uOpacity: { value: 0.08 },
      uWindow: { value: new Matrix4() },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
  });
}
