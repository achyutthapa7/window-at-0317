/** Approximate black-body colour (Tanner Helland), returned as linear RGB 0..1.
 * Same formula as art/scripts/kit/night.py, so baked spill and runtime rooms agree. */
export function kelvinToLinear(kelvin: number): [number, number, number] {
  const t = kelvin / 100;
  const r = t <= 66 ? 1 : Math.min(1, 1.292936 * (t - 60) ** -0.1332);
  const g = t <= 66 ? 0.3900815 * Math.log(t) - 0.6318414 : 1.1298909 * (t - 60) ** -0.0755;
  const b = t >= 66 ? 1 : t <= 19 ? 0 : 0.5432068 * Math.log(t - 10) - 1.1962541;
  const lin = (c: number) => {
    const v = Math.max(0, Math.min(1, c));
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return [lin(r), lin(g), lin(b)];
}
