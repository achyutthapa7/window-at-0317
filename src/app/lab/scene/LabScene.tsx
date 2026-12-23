"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DEFAULT_LOOK, type Look } from "@/scene/look";
import { LookPanel } from "./LookPanel";

/** Client-only: WebGL never renders on the server. */
const SceneRoot = dynamic(() => import("@/scene/SceneRoot").then((m) => m.SceneRoot), {
  ssr: false,
});

export function LabScene() {
  const panel = useSearchParams().get("panel") === "1";
  const [look, setLook] = useState<Look>(DEFAULT_LOOK);
  const [bins, setBins] = useState<number[]>([]);
  return (
    <>
      <div style={{ position: "fixed", inset: 0 }} aria-hidden="true" data-testid="lab-stage">
        <SceneRoot look={look} probe onHistogram={panel ? setBins : undefined} />
      </div>
      {panel ? <LookPanel look={look} onChange={setLook} bins={bins} /> : null}
    </>
  );
}
