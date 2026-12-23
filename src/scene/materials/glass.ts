/**
 * Thin glass over the interior (guide §3): Schlick Fresnel (F0 0.04) reflecting the
 * same night sky gradient as Sky.tsx, a faint green edge tint, and per-window roughness
 * variation (old panes are never perfectly flat). GLSL chunk, used by interiorMapping.
 */
export const glassChunk = /* glsl */ `
  vec3 nightSky(vec3 dir) {
    float h = dir.y;
    vec3 top = vec3(0.0021, 0.0034, 0.0070);   // #070B14 (linear)
    vec3 horizon = vec3(0.0103, 0.0168, 0.0331); // #1A2333
    vec3 glow = vec3(0.0409, 0.0273, 0.0174);    // #3A2E24
    vec3 sky = mix(horizon, top, smoothstep(0.0, 0.45, h));
    sky = mix(sky, glow, exp(-max(h, 0.0) * 28.0) * 0.55);
    return h < 0.0 ? glow * 0.25 : sky;
  }

  vec3 glassOver(vec3 interior, vec3 normal, vec3 toEye, float seed) {
    float cosT = clamp(dot(normal, toEye), 0.0, 1.0);
    float fresnel = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
    vec3 r = reflect(-toEye, normal);
    // Slightly warped panes: wobble the reflected direction per window.
    r.y += (seed - 0.5) * 0.06;
    vec3 reflection = nightSky(normalize(r)) * (0.9 + 0.4 * seed);
    vec3 edgeTint = vec3(0.92, 1.0, 0.95);
    return mix(interior * edgeTint, reflection, fresnel) + reflection * 0.35;
  }
`;
