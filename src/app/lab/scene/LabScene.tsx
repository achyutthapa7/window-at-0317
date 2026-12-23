"use client";

import dynamic from "next/dynamic";

/** Client-only: WebGL never renders on the server. */
const SceneRoot = dynamic(() => import("@/scene/SceneRoot").then((m) => m.SceneRoot), {
  ssr: false,
});

export function LabScene() {
  return (
    <div style={{ position: "fixed", inset: 0 }} aria-hidden="true" data-testid="lab-stage">
      <SceneRoot probe />
    </div>
  );
}
