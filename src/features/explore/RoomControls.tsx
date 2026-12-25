"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { LOOK_DEG_PER_PX } from "@/scene/camera/standpointMath";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { visit } from "@/scene/interaction/visit";
import { SoundToggle } from "@/features/sound/SoundToggle";
import { ignoresKeys } from "./keys";
import { useCoarsePointer } from "./useCoarsePointer";
import { type DragSink, useDragInput } from "./useDragInput";
import styles from "./RoomControls.module.css";

type Props = {
  room: string;
  standpoints: { id: string; label: string }[];
  /** CP43: the way to the stairwell from an apartment or the roof (its label). */
  stairs?: string;
};

const LOOK_SINK: DragSink = {
  // Grab the room: dragging right turns the view left, as in a panorama.
  drag: (dx, dy) => visit.look({ dYaw: dx * LOOK_DEG_PER_PX, dPitch: dy * LOOK_DEG_PER_PX }),
  // CP40: a tap notices what is under it (the scene raycasts; the DOM runs the effect).
  tap: (x, y) => roomWorld.tap({ x, y }),
  // CP51: pinch or wheel looks closer (a narrower view, never a walk).
  zoom: (factor) => visit.zoom(factor),
  point: (p) => roomWorld.point(p),
};
const ZOOM_KEYS: Record<string, number> = { "+": 0.85, "=": 0.85, "-": 1 / 0.85 };
const LOOK_KEYS: Record<string, { dYaw?: number; dPitch?: number }> = {
  ArrowLeft: { dYaw: 10 },
  ArrowRight: { dYaw: -10 },
  ArrowUp: { dPitch: 5 },
  ArrowDown: { dPitch: -5 },
};

/**
 * The room's controls (07 §8, CP39): where to stand (the standpoint row, also the
 * keyboard route), look-around by drag or arrow keys, and the way out: the Exit link,
 * Escape or browser back. Standpoints show only while the 3D room is shown. CP43: the
 * stairs link goes straight to the stairwell (a fade, never the exterior).
 */
export function RoomControls({ room, standpoints, stairs }: Props) {
  const router = useRouter();
  const v = useSyncExternalStore(visit.subscribe, visit.get, visit.server);
  const live = v.wanted === room;
  const inside = live && v.phase === "inside";
  // CP47 (07 §9): touch hints say "tap" and "drag".
  const coarse = useCoarsePointer();
  // CP50: the hint steps back after the first look around, as on the exterior.
  const [looked, setLooked] = useState(false);
  const sink = useMemo<DragSink>(
    () => ({
      ...LOOK_SINK,
      drag: (dx, dy) => {
        setLooked(true);
        LOOK_SINK.drag(dx, dy);
      },
    }),
    [],
  );
  useDragInput(inside, sink);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ignoresKeys(e.target, e)) return;
      if (e.key === "Escape") return router.push("/");
      const look = LOOK_KEYS[e.key];
      const zoom = ZOOM_KEYS[e.key];
      if ((!look && !zoom) || visit.get().phase !== "inside") return;
      e.preventDefault();
      if (look) visit.look(look);
      if (zoom) visit.zoom(zoom);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className={styles.controls}>
      {inside ? (
        <nav aria-label="Where to stand" className={styles.stands}>
          {standpoints.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={styles.stand}
              aria-pressed={v.standpoint === i}
              onClick={() => visit.go(i)}
            >
              {s.label}
            </button>
          ))}
        </nav>
      ) : null}
      {inside ? (
        <p className={styles.hint} data-hidden={looked ? "" : undefined} aria-hidden={looked}>
          {coarse
            ? "Drag to look around, tap a thing to notice it"
            : "Drag or use the arrow keys to look around"}
        </p>
      ) : null}
      <div className={styles.stands}>
        {stairs ? (
          <Link
            href="/room/stairwell"
            className={styles.exit}
            onClick={() => window.scrollTo(0, 0)}
          >
            {stairs}
          </Link>
        ) : null}
        <Link href="/" className={styles.exit}>
          Leave the room
        </Link>
        <SoundToggle className={styles.exit} />
      </div>
    </div>
  );
}
