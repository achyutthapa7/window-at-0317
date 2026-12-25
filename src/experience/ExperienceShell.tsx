"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { highlight } from "@/scene/interaction/highlight";
import type { SlotState } from "@/scene/building/slotStates";
import { detectTier } from "@/scene/quality/detectTier";
import type { TierChoice } from "@/scene/quality/chooseTier";
import type { Tier } from "@/scene/tier";
import { useReducedMotion } from "@/ui/useReducedMotion";
import { fpsToBucket } from "@/shared/analytics/events";
import { track } from "@/shared/analytics/track";
import { Poster } from "./Poster";
import { PosterHotspot } from "./PosterHotspot";
import { useSimpleMode } from "./simpleMode";
import { usePathname, useRouter } from "next/navigation";
import { entrances as entranceStore } from "@/scene/interaction/entrances";
import { glimpse } from "@/scene/interaction/glimpse";
import { sequence } from "@/scene/interaction/sequence";
import { insideMoment, roomSlug, viewFor } from "./machine";
import { visit } from "@/scene/interaction/visit";
import { useWorld, world } from "@/features/explore/world";
import { ASSETS } from "@/scene/assets";
import {
  isRoomId,
  LOCKED_SPACES,
  MOMENT_ROOM,
  ROOM_STAGES,
  type RoomId,
} from "@content/world/stage";
import { explore as exploreStore } from "@/scene/interaction/explore";
import { useReleaseLight } from "./useReleaseLight";
import { useRouteSync } from "./useRouteSync";
import styles from "./ExperienceShell.module.css";

/** Client-only: WebGL never renders on the server. */
const SceneRoot = dynamic(() => import("@/scene/SceneRoot").then((m) => m.SceneRoot), {
  ssr: false,
});

type Props = {
  /** Tonight's slot, or null when there is no current window. */
  currentSlot: string | null;
  /** Static tier: where the hotspot leads (the reader). */
  href?: string;
  /** Released archive windows (slot ids only). */
  archivedSlots?: readonly string[];
  /** Today's cycle date: its reader route opens the hero window. */
  currentDate?: string | null;
  /** Lab/test: skip detection. */
  forceTier?: TierChoice;
  onTier?: (tier: TierChoice) => void;
};

type Stage = "poster" | "fading" | "scene";
const NONE: readonly string[] = [];

/**
 * The arrival (CP11): the poster paints first (LCP); the tier is detected; on WebGL
 * tiers the scene mounts behind the poster, which fades once the building has
 * rendered, and only then does the camera ease to the current window. Without WebGL2
 * (or after a context loss) the poster stays, with the current window as a hotspot.
 * CP14 mounts this in the experience layout (`Stage`) and syncs it to the URL.
 */
const darkOf = () => visit.get().dark;

export function ExperienceShell({
  currentSlot,
  currentDate = null,
  archivedSlots = NONE,
  href,
  forceTier,
  onTier,
}: Props) {
  const reduced = useReducedMotion();
  const simple = useSimpleMode();
  const [detected, setTier] = useState<TierChoice | null>(forceTier ?? null);
  const [lost, setLost] = useState(false);
  // A lost context always wins; then a lab pin; then simple view; then detection.
  const tier: TierChoice | null = lost
    ? "static"
    : (forceTier ?? (simple ? "static" : simple === null ? null : detected));
  const [stage, setStage] = useState<Stage>("poster");
  const pointed = useSyncExternalStore(highlight.subscribe, highlight.get, () => null);
  // CP19: the 03:17 release; the previous window cools to archived instead of at once.
  const release = useReleaseLight(currentSlot, reduced);
  const cooling = release.cooling;
  const states = useMemo<Record<string, SlotState>>(
    () => ({
      ...Object.fromEntries(archivedSlots.map((s) => [s, "archived" as const])),
      // The archive entry in focus: its window warms (lit, curtain open) while focused, CP20.
      ...(pointed && archivedSlots.includes(pointed) ? { [pointed]: "inhabited" as const } : {}),
      ...(cooling && cooling !== currentSlot ? { [cooling]: "cooling" as const } : {}),
      ...(currentSlot ? { [currentSlot]: "current" as const } : {}),
    }),
    [currentSlot, archivedSlots, pointed, cooling],
  );

  useEffect(() => {
    if (forceTier || simple !== false) return;
    let live = true;
    void detectTier().then((t) => live && setTier(t));
    return () => {
      live = false;
    };
  }, [forceTier, simple]);
  useEffect(() => {
    if (tier) onTier?.(tier);
  }, [tier, onTier]);
  // CP33 beacons (aggregate, no identifiers): the tier a page starts on, one FPS sample,
  // and a lost WebGL context. A lab pin is not a visitor's tier, so it is not sent.
  const reported = useRef(false);
  useEffect(() => {
    if (!tier || forceTier || reported.current) return;
    reported.current = true;
    track({ name: "quality_tier", tier });
  }, [tier, forceTier]);
  const liveTier = useRef<Tier | null>(null);
  const onTierChange = useCallback((t: Tier) => {
    liveTier.current = t;
  }, []);
  const onFpsSample = useCallback(
    (fps: number, t: Tier) => track({ name: "fps_bucket", tier: t, bucket: fpsToBucket(fps) }),
    [],
  );

  const onReady = useCallback(() => setStage("fading"), []);
  useEffect(() => {
    // transitionend can be skipped (hidden tab, transition overridden): never get stuck.
    if (stage !== "fading") return;
    const id = setTimeout(() => setStage("scene"), 900);
    return () => clearTimeout(id);
  }, [stage]);
  const onLost = useCallback(() => {
    if (liveTier.current) track({ name: "webgl_context_lost", tier: liveTier.current });
    setLost(true);
    setStage("poster");
  }, []);
  const webgl = tier !== null && tier !== "static";
  useRouteSync(currentDate, webgl && stage === "scene");
  const pathname = usePathname();
  const view = viewFor(pathname);
  // CP39: the URL is the truth for room visits; the scene's director follows it.
  const slug = roomSlug(pathname);
  // CP44: a hidden space is entered only once opened on this device, and only with art.
  const { unlocked } = useWorld();
  const enterable =
    slug !== null &&
    isRoomId(slug) &&
    Object.hasOwn(ASSETS.rooms, slug) &&
    (!LOCKED_SPACES.has(slug) || unlocked.has(slug));
  // CP63 (D91): the moment room, only behind today's window (never an archived one).
  const moment = insideMoment(pathname, currentDate) && Object.hasOwn(ASSETS.rooms, MOMENT_ROOM);
  const wantedRoom = webgl ? (enterable ? slug : moment ? MOMENT_ROOM : null) : null;
  // CP50: the windows and doors that can be entered from the building right now.
  const unlockedKey = [...unlocked].sort().join("|");
  const entrances = useMemo(
    () =>
      (Object.keys(ROOM_STAGES) as RoomId[]).filter(
        (id) =>
          Object.hasOwn(ASSETS.rooms, id) &&
          (!LOCKED_SPACES.has(id) || unlockedKey.split("|").includes(id)),
      ),
    [unlockedKey],
  );
  const router = useRouter();
  const lit = useSyncExternalStore(entranceStore.subscribe, entranceStore.lit, () => null);
  useEffect(
    () =>
      entranceStore.onPick((id) => {
        window.scrollTo(0, 0);
        router.push(`/room/${id}`);
      }),
    [router],
  );
  // CP58: the building's other windows: today's opens the reader, an archived one the
  // archive, a glimpse brings the camera to its glass (D87).
  useEffect(
    () =>
      entranceStore.onPickWindow((w) => {
        if (w.role.kind === "current") sequence.select();
        else if (w.role.kind === "archived") router.push("/archive");
        else if (w.role.kind === "glimpse") glimpse.open(w.role.glimpse);
      }),
    [router],
  );
  useEffect(() => visit.want(wantedRoom), [wantedRoom]);
  // CP40: public context for discoveries: the released cycle date only.
  useEffect(
    () => world.setContext({ cycleDate: currentDate, released: currentDate !== null }),
    [currentDate],
  );
  const dark = useSyncExternalStore(visit.subscribe, darkOf, darkOf);
  const wide = view === "archive";
  // CP38: the bounded orbit, on the exterior route once the live scene shows.
  const explore = webgl && stage === "scene" && view === "building";
  useEffect(() => exploreStore.setEnabled(explore), [explore]);
  // CP58: a glimpse belongs to the building view; leaving it steps back from the glass.
  useEffect(() => {
    if (view !== "building") glimpse.close();
  }, [view]);

  return (
    <div
      className={styles.shell}
      data-stage-state={stage}
      data-tier={tier ?? "detecting"}
      data-highlight={pointed ?? undefined}
      data-entrance={lit ?? undefined}
    >
      {webgl ? (
        <div className={styles.canvas}>
          <SceneRoot
            tier={tier as Tier}
            guard
            slotStates={states}
            heroLight={release.light}
            cool={release.cool}
            wide={wide}
            explore={explore}
            still={reduced}
            settled={stage === "scene"}
            onReady={onReady}
            onContextLost={onLost}
            onTierChange={onTierChange}
            entrances={entrances}
            onFpsSample={onFpsSample}
          />
        </div>
      ) : null}
      <div
        className={styles.poster}
        onTransitionEnd={() => stage === "fading" && setStage("scene")}
      >
        <Poster faded={stage !== "poster"}>
          {tier === "static" && currentSlot ? (
            <PosterHotspot slot={currentSlot} href={href} />
          ) : null}
        </Poster>
      </div>
      <div className={styles.fade} data-dark={dark ? "" : undefined} />
      <p className={styles.status} role="status">
        {tier === null || (webgl && stage === "poster") ? "Lighting the building…" : ""}
      </p>
    </div>
  );
}
