import type { Metadata } from "next";
import { Suspense } from "react";
import { LabShell } from "./LabShell";

export const metadata: Metadata = { title: "Lab · Shell", robots: { index: false } };

/** Dev-only: the arrival (poster → scene, static fallback) on a mock current slot. */
export default function LabShellPage() {
  return (
    <Suspense fallback={null}>
      <LabShell />
    </Suspense>
  );
}
