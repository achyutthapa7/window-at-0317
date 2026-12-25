import { ShaderMaterial, type Texture, UniformsLib, UniformsUtils } from "three";
import { glassChunk } from "./glass";

/**
 * Interior mapping for every non-hero window (guide §3, D56). The room atlas was
 * rendered by art/scripts/render_interiors.py from a pinhole camera C at (0, 0, cDist)
 * in window space, covering ±extent metres. Here the real view ray is intersected with
 * the room box and the hit point is re-projected through C, giving parallax from one
 * image per room. Per-instance: aTint (light colour), aParams (state, room, curtain,
 * seed). States: 0 dark, 1 inhabited, 2 archived, 3 current, 4 expectant (guide §5).
 * CP45 (07 §7): aLife marks a few inhabited windows for slow loops, gated by uLife
 * (high and medium tiers): 1 a curtain in a draught, 2 someone crossing behind drawn
 * sheers. Both are frozen with the rest when uTime stays 0 (reduced motion).
 */
export type InteriorAtlas = {
  texture: Texture;
  cols: number;
  rows: number;
  cDist: number;
  extent: number;
  room: { x: number; zmin: number; zmax: number; depth: number };
};

const vertexShader = /* glsl */ `
  attribute vec3 aTint;
  attribute vec4 aParams;
  attribute vec2 aOffset; // pane centre in room space (0 for the window, set for doors)
  attribute float aLife;
  varying vec3 vLocal;
  varying vec3 vCamLocal;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vTint;
  varying vec4 vParams;
  varying float vLife;
  #include <fog_pars_vertex>
  void main() {
    mat4 inst = modelMatrix * instanceMatrix;
    vec3 off = vec3(aOffset, 0.0);
    vLocal = position + off;
    vCamLocal = (inverse(inst) * vec4(cameraPosition, 1.0)).xyz + off;
    vec4 world = inst * vec4(position, 1.0);
    vWorldPos = world.xyz;
    vWorldNormal = normalize(mat3(inst) * vec3(0.0, 0.0, 1.0));
    vTint = aTint;
    vParams = aParams;
    vLife = aLife;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec2 uGrid;
  uniform float uCDist;
  uniform float uExtent;
  uniform vec4 uRoom; // x half-width, zmin, zmax, depth (window space: y up, -z in)
  uniform float uTime;
  uniform float uInterior;
  uniform float uLife;
  uniform float uCool;
  uniform vec4 uHover; // CP58: xyz the pointed window's centre (world), w 0..1 strength
  varying float vLife;
  varying vec3 vLocal;
  varying vec3 vCamLocal;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vTint;
  varying vec4 vParams;
  #include <fog_pars_fragment>
  ${glassChunk}

  vec3 roomColor(vec3 p, vec3 dir, float room) {
    vec3 hi = vec3(uRoom.x, uRoom.z, 0.0);
    vec3 lo = vec3(-uRoom.x, uRoom.y, -uRoom.w);
    vec3 t = (mix(lo, hi, step(0.0, dir)) - p) / dir;
    float tHit = min(min(t.x, t.y), t.z);
    vec3 hit = p + dir * tHit;
    vec2 proj = hit.xy * uCDist / (uCDist - hit.z) / uExtent; // -1..1
    vec2 uv = clamp(proj * 0.5 + 0.5, 0.004, 0.996);
    vec2 cell = vec2(mod(room, uGrid.x), floor(room / uGrid.x));
    vec2 atlasUv = vec2((cell.x + uv.x) / uGrid.x, (cell.y + 1.0 - uv.y) / uGrid.y);
    return texture2D(uAtlas, atlasUv).rgb;
  }

  void main() {
    float state = vParams.x;
    float seed = vParams.w;
    vec3 p = vLocal;
    vec3 dir = normalize(vLocal - vCamLocal);
    if (seed > 0.5) { p.x = -p.x; dir.x = -dir.x; } // mirrored rooms double the variety
    vec3 room = dir.z < 0.0 ? roomColor(p, dir, vParams.y) : vec3(0.0);

    // Light level by state (restrained; guide §5).
    float level = 0.0;
    float curtain = vParams.z;
    if (state > 0.5 && state < 1.5) level = 1.0;
    else if (state < 2.5 && state > 1.5) { level = 0.42; curtain = 1.0; }
    else if (state < 3.5 && state > 2.5) { level = 1.55; curtain = 0.0; }
    else if (state > 3.5 && state < 4.5) level = 0.12 * (0.5 + 0.5 * sin(uTime * 0.35));
    // CP19: the previous window cools from its current light to archived at 03:17.
    else if (state > 4.5 && state < 5.5) { level = mix(1.55, 0.42, uCool); curtain = uCool; }
    // CP50: a room's window under the pointer: warm, brighter than lived-in, open.
    else if (state > 5.5) { level = 1.35; curtain = 0.0; }
    vec3 light = vTint * level;
    // TV-blue flicker in a few inhabited rooms (spec §7: at most 3).
    if (state > 0.5 && state < 1.5 && seed > 0.985) {
      float f = 0.6 + 0.4 * sin(uTime * 7.0 + seed * 40.0) * sin(uTime * 2.3);
      light = mix(light, vec3(0.35, 0.5, 1.0) * f, 0.6);
    }
    vec3 interior = room * light * uInterior;

    // CP45: the slow loops, only in an inhabited window and only on high/medium tiers.
    float alive = uLife * step(0.5, state) * step(state, 1.5);
    float sway = alive * step(0.5, vLife) * step(vLife, 1.5);
    float walker = alive * step(1.5, vLife);
    if (walker > 0.5) curtain = 1.0; // drawn sheers, someone behind them
    if (sway > 0.5) curtain = max(curtain, 0.3); // a curtain that can move
    float shade = 0.0;
    if (walker > 0.5) {
      // A figure crossing the room in 26 s, out of view for part of the way.
      // Soft-edged (seen through the sheer): a torso capsule and a head on top.
      float x = -1.6 + 3.2 * fract(uTime / 26.0 + seed);
      vec2 q = vec2(vLocal.x - x, vLocal.y);
      float torso = length(vec2(q.x, q.y - clamp(q.y, -1.0, 0.16))) - 0.16;
      float head = length(q - vec2(0.0, 0.4)) - 0.09;
      shade = smoothstep(0.05, -0.03, min(torso, head));
      interior *= 1.0 - 0.75 * shade;
    }

    // Sheer curtain just behind the glass: side panels (inhabited) or drawn (archived).
    float half_ = 0.75;
    float draught = sway * sin(uTime * 0.698 + seed * 20.0); // a 9 s breath
    float open_ = (1.0 - curtain) * half_ + 0.1 * draught;
    float covered = step(open_, abs(vLocal.x));
    float folds = 0.8 + 0.2 * sin(vLocal.x * 42.0 + seed * 9.0 + 0.8 * draught);
    vec3 sheer = vec3(0.95, 0.9, 0.82) * folds * (light * 0.55 + 0.004) * (1.0 - 0.6 * shade);
    interior = mix(interior, sheer, covered * 0.7 * step(0.01, curtain));

    vec3 toEye = normalize(cameraPosition - vWorldPos);
    vec3 col = glassOver(interior, normalize(vWorldNormal), toEye, seed);
    // CP58: the window under the pointer answers it: a little more of its own light,
    // and a faint warm sheen on the glass, so a dark window glints and never "turns on".
    float hov = uHover.w * (1.0 - smoothstep(0.85, 1.35, distance(vWorldPos, uHover.xyz)));
    col = col * (1.0 + 0.3 * hov) + vec3(0.04, 0.03, 0.018) * hov;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function createInteriorMaterial(atlas: InteriorAtlas): ShaderMaterial {
  const { room } = atlas;
  return new ShaderMaterial({
    fog: true,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      uAtlas: { value: atlas.texture },
      uGrid: { value: [atlas.cols, atlas.rows] },
      uCDist: { value: atlas.cDist },
      uExtent: { value: atlas.extent },
      // Blender room space (x, depth +y, z up) → window space (x, y up, -z inward).
      uRoom: { value: [room.x, room.zmin, room.zmax, room.depth] },
      uTime: { value: 0 },
      uInterior: { value: 1 },
      uLife: { value: 0 },
      uCool: { value: 1 },
      uHover: { value: [0, 0, 0, 0] },
    },
    vertexShader,
    fragmentShader,
  });
}
