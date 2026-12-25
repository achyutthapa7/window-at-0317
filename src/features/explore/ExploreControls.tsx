"use client";

import { useEffect, useSyncExternalStore } from "react";
import { explore } from "@/scene/interaction/explore";
import { entrances } from "@/scene/interaction/entrances";
import { SPACES } from "@content/world/spaces";
import { Button } from "@/ui/Button/Button";
import { ignoresKeys, orbitKey } from "./keys";
import { DRAG_DEG_PER_PX } from "@/scene/camera/orbitMath";
import { useCoarsePointer } from "./useCoarsePointer";
import { type DragSink, useDragInput } from "./useDragInput";
import styles from "./ExploreControls.module.css";

const SERVER = { mode: "overview", touched: false, enabled: false } as const;
const ORBIT_SINK: DragSink = {
  drag: (dx, dy) => explore.input({ dYaw: -dx * DRAG_DEG_PER_PX, dPitch: dy * DRAG_DEG_PER_PX }),
  zoom: (zoom) => explore.input({ zoom }),
  // CP50: the building's windows and doors are raycast in the scene from these.
  tap: (x, y) => entrances.tap({ x, y }),
  point: (p) => entrances.point(p),
};
const hoveredOf = () => entrances.get().hovered;
/**
 * The exterior orbit's DOM side (07 §8, CP38): the "Drag to look around" hint (fades
 * after the first drag), "Back to the building" while orbiting, and the keyboard
 * route (arrows orbit, + and − zoom, Escape returns). Lives in the content layer (the
 * stage is aria-hidden); shows only while the shell enables the orbit.
 */
export function ExploreControls() {
  const { mode, touched, enabled } = useSyncExternalStore(
    explore.subscribe,
    explore.get,
    () => SERVER,
  );
  const coarse = useCoarsePointer();
  const hovered = useSyncExternalStore(entrances.subscribe, hoveredOf, () => null);
  useDragInput(enabled, ORBIT_SINK);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (ignoresKeys(e.target, e)) return;
      if (e.key === "Escape") {
        if (explore.get().mode !== "overview") explore.reset();
        return;
      }
      const input = orbitKey(e.key);
      if (!input) return;
      e.preventDefault(); // arrows would scroll the page
      explore.input(input);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);

  // While orbiting, the page text steps back so the building can be seen (CSS).
  const orbiting = enabled && mode !== "overview";
  useEffect(() => {
    const root = document.documentElement;
    if (orbiting) root.dataset.orbiting = "";
    else delete root.dataset.orbiting;
  }, [orbiting]);

  if (!enabled) return null;
  return (
    <div className={styles.controls}>
      {/* CP50: a pointed-at window is named here, never on the facade (pointer only;
          the directory and its links are the keyboard and screen-reader route). */}
      {hovered ? (
        <p className={styles.hint} data-entrance={hovered} aria-hidden="true">
          {SPACES[hovered].title} · {SPACES[hovered].kind}
        </p>
      ) : (
        <p className={styles.hint} data-hidden={touched ? "" : undefined} aria-hidden={touched}>
          {coarse
            ? "Drag to look around, tap a lit window to go in"
            : "Drag to look around, or use the arrow keys"}
        </p>
      )}
      {mode !== "overview" ? (
        <Button className={styles.reset} onClick={explore.reset}>
          Back to the building
        </Button>
      ) : null}
    </div>
  );
}
