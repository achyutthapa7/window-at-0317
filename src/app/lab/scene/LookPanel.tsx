"use client";

import type { ReactNode } from "react";
import type { Look } from "@/scene/look";
import styles from "./lab-scene.module.css";

const CONTROLS: { key: keyof Look; label: string; min: number; max: number }[] = [
  { key: "exposure", label: "Exposure", min: 0.2, max: 4 },
  { key: "lightmap", label: "Lightmap", min: 0.2, max: 4 },
  { key: "emissive", label: "Emissive", min: 0, max: 4 },
];

type Props = { look: Look; onChange: (look: Look) => void; bins: number[]; children?: ReactNode };

/** Dev-only look-dev panel (CP05): exposure sliders and a luminance histogram. */
export function LookPanel({ look, onChange, bins, children }: Props) {
  const total = bins.reduce((a, b) => a + b, 0) || 1;
  const peak = Math.max(...bins, 1);
  const black = ((bins[0] ?? 0) / total) * 100;
  return (
    <aside className={styles.panel} aria-label="Look development">
      {CONTROLS.map(({ key, label, min, max }) => (
        <label key={key} className={styles.row}>
          <span>
            {label} <output>{look[key].toFixed(2)}</output>
          </span>
          <input
            type="range"
            aria-label={label}
            min={min}
            max={max}
            step={0.05}
            value={look[key]}
            onChange={(e) => onChange({ ...look, [key]: Number(e.target.value) })}
          />
        </label>
      ))}
      <figure className={styles.histogram}>
        <div className={styles.bars} aria-hidden="true">
          {bins.map((n, i) => (
            <span key={i} style={{ height: `${(n / peak) * 100}%` }} />
          ))}
        </div>
        <figcaption>Luminance, black → white · crushed black {black.toFixed(1)}%</figcaption>
      </figure>
      {children}
    </aside>
  );
}
