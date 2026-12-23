"use client";

import { useSearchParams } from "next/navigation";
import { ExperienceShell } from "@/experience/ExperienceShell";
import type { TierChoice } from "@/scene/quality/chooseTier";

declare global {
  interface Window {
    /** Lab/e2e only: the tier the shell settled on. */
    __shellTier?: TierChoice;
  }
}

const TIERS: readonly TierChoice[] = ["high", "medium", "low", "static"];
const report = (t: TierChoice) => {
  window.__shellTier = t;
};

/** `?tier=static|low|medium|high` pins the tier; default: detection. */
export function LabShell() {
  const param = useSearchParams().get("tier") as TierChoice | null;
  const force = param && TIERS.includes(param) ? param : undefined;
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <ExperienceShell
        currentSlot="WIN_F06_B04_A"
        href="/m/mock"
        forceTier={force}
        onTier={report}
      />
    </div>
  );
}
