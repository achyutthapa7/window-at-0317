"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { Shot } from "@/scene/camera/shots";
import { featuresFromOff } from "@/scene/features";
import type { Tier } from "@/scene/tier";
import { useReducedMotion } from "@/ui/useReducedMotion";
import { LabPoster } from "./LabPoster";
import { ReaderStub } from "./ReaderStub";
import { reportTier, useDetectedTier } from "./useDetectedTier";
import type { HeroLightState } from "@/scene/materials/windowLight";

const HERO_STATES: readonly HeroLightState[] = ["dormant", "expectant", "current", "open"];
import { DEFAULT_LOOK, type Look } from "@/scene/look";
import type { SlotState } from "@/scene/building/slotStates";
import { LookPanel } from "./LookPanel";
import { mockStates, SlotPanel } from "./SlotPanel";

/** Client-only: WebGL never renders on the server. */
const SceneRoot = dynamic(() => import("@/scene/SceneRoot").then((m) => m.SceneRoot), {
  ssr: false,
});

export function LabScene() {
  const params = useSearchParams();
  return params.get("poster") === "1" ? <LabPoster /> : <LabSceneMain />;
}

function LabSceneMain() {
  const params = useSearchParams();
  const panel = params.get("panel") === "1";
  const shot = useMemo(() => parseShot(params.get("cam")), [params]);
  const features = useMemo(() => featuresFromOff(params.get("off")), [params]);
  const tierParam = params.get("tier");
  const heroParam = params.get("hero");
  const heroLight: HeroLightState = HERO_STATES.includes(heroParam as HeroLightState)
    ? (heroParam as HeroLightState)
    : "current";
  // `?tier=` pins a tier (no guard); otherwise detect it like the real app will.
  const pinned: Tier | null =
    tierParam === "high" || tierParam === "medium" || tierParam === "low" ? tierParam : null;
  const detected = useDetectedTier(pinned === null);
  const tier: Tier | null = pinned ?? detected;
  const reduced = useReducedMotion();
  const [look, setLook] = useState<Look>(DEFAULT_LOOK);
  const [bins, setBins] = useState<number[]>([]);
  const [panelStates, setStates] = useState<Record<string, SlotState>>(mockStates);
  const [selected, setSelected] = useState("WIN_F06_B04_A");
  // `?cooling=<slot>&cool=<0..1>` (CP19): review the release's cooling window.
  const coolingParam = params.get("cooling");
  const cool = Math.min(1, Math.max(0, Number(params.get("cool") ?? 1) || 0));
  const states = useMemo(
    () => (coolingParam ? { ...panelStates, [coolingParam]: "cooling" as const } : panelStates),
    [panelStates, coolingParam],
  );
  if (!tier) return null;
  return (
    <>
      <div style={{ position: "fixed", inset: 0 }} aria-hidden="true" data-testid="lab-stage">
        <SceneRoot
          look={look}
          slotStates={states}
          shot={shot}
          features={features}
          tier={tier}
          guard={pinned === null}
          onTierChange={reportTier}
          heroLight={heroLight}
          cool={cool}
          still={reduced}
          probe
          onHistogram={panel ? setBins : undefined}
        />
      </div>
      <ReaderStub />
      {panel ? (
        <LookPanel look={look} onChange={setLook} bins={bins}>
          <SlotPanel
            states={states}
            onChange={setStates}
            selected={selected}
            onSelect={setSelected}
          />
        </LookPanel>
      ) : null}
    </>
  );
}

/** `?cam=px,py,pz,tx,ty,tz,fov` (lab only): a fixed camera, no lens shift. */
function parseShot(raw: string | null): Shot | undefined {
  const n = raw?.split(",").map(Number);
  if (!n || n.length !== 7 || n.some((v) => !Number.isFinite(v))) return undefined;
  return { position: [n[0]!, n[1]!, n[2]!], target: [n[3]!, n[4]!, n[5]!], fov: n[6]!, shift: 0 };
}
