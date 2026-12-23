import type { Metadata } from "next";
import { Suspense } from "react";
import { LabScene } from "./LabScene";

export const metadata: Metadata = { title: "Lab · Scene", robots: { index: false } };

/**
 * Dev-only scene sandbox: fixed establishing shot; `?panel=1` adds the look-dev panel
 * (exposure, lightmap and emissive multipliers, luminance histogram).
 */
export default function LabScenePage() {
  return (
    <Suspense fallback={null}>
      <LabScene />
    </Suspense>
  );
}
