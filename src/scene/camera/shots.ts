/**
 * Camera shots from BUILDING_SPEC §10 (glTF/Three.js world metres, facade A faces +Z).
 * Lens shift keeps verticals vertical: the camera looks horizontally and the frame is
 * raised by `shift` (fraction of frame height), like an architectural shift lens.
 */
export type Shot = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  shift: number;
};

export const SHOTS = {
  establishingDesktop: { position: [44, 1.6, 58], target: [16, 1.6, 0], fov: 44, shift: 0.3 },
  // Tuned in /lab (CP03): shift 0.24 centres the 38.3 m block in the frame, as §10 intends.
  establishingMobile: { position: [16, 1.6, 66], target: [16, 1.6, 0], fov: 58, shift: 0.24 },
} satisfies Record<string, Shot>;

/** Portrait viewports use the mobile composition (spec §10). */
export const establishingFor = (aspect: number): Shot =>
  aspect < 1 ? SHOTS.establishingMobile : SHOTS.establishingDesktop;
