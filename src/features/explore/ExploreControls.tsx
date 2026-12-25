"use client";

import { useEffect, useSyncExternalStore } from "react";
import { explore } from "@/scene/interaction/explore";
import { entrances, type HoveredWindow } from "@/scene/interaction/entrances";
import { glimpse } from "@/scene/interaction/glimpse";
import { SPACES } from "@content/world/spaces";
import { ARCHIVED_HINT, CURRENT_HINT, GLIMPSES, plainLine } from "@content/world/glimpses";
import { Button } from "@/ui/Button/Button";
import { ignoresKeys, orbitKey } from "./keys";
import { DRAG_DEG_PER_PX } from "@/scene/camera/orbitMath";
import { useCoarsePointer } from "./useCoarsePointer";
import { type DragSink, useDragInput } from "./useDragInput";
import styles from "./ExploreControls.module.css";

const SERVER = { mode: "overview", touched: false, enabled: false } as const;
const ORBIT_SINK: DragSink = {
  // CP58: while a glimpse holds the camera at a window, the orbit waits.
  drag: (dx, dy) => {
    if (!glimpse.active())
      explore.input({ dYaw: -dx * DRAG_DEG_PER_PX, dPitch: dy * DRAG_DEG_PER_PX });
  },
  zoom: (zoom) => {
    if (!glimpse.active()) explore.input({ zoom });
  },
  // CP50: the building's windows and doors are raycast in the scene from these.
  tap: (x, y) => entrances.tap({ x, y }),
  point: (p) => entrances.point(p),
};
const hoveredOf = () => entrances.get().window;

/** CP58: what the hint line says about the window under the pointer. */
function hintFor(w: HoveredWindow): string {
  switch (w.role.kind) {
    case "room": {
      const space = SPACES[w.role.room];
      return `${space.title} · ${space.kind}`;
    }
    case "glimpse":
      return GLIMPSES[w.role.glimpse].title;
    case "current":
      return CURRENT_HINT;
    case "archived":
      return ARCHIVED_HINT;
    case "plain":
      return plainLine(w.slot, w.lit);
  }
}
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
  const glimpsing = useSyncExternalStore(glimpse.subscribe, glimpse.active, () => false);
  useDragInput(enabled, ORBIT_SINK);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (ignoresKeys(e.target, e)) return;
      if (e.key === "Escape") {
        if (glimpse.active()) return; // the glimpse's own panel steps back first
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

  // CP58: a glimpse has its own panel and its own way back.
  if (!enabled || glimpsing) return null;
  return (
    <div className={styles.controls}>
      {/* CP50: a pointed-at window is named here, never on the facade (pointer only;
          the directory and its links are the keyboard and screen-reader route). */}
      {hovered ? (
        <p
          className={styles.hint}
          data-entrance={hovered.role.kind === "room" ? hovered.role.room : undefined}
          data-window={hovered.slot}
          data-role={hovered.role.kind}
          aria-hidden="true"
        >
          {hintFor(hovered)}
        </p>
      ) : (
        <p className={styles.hint} data-hidden={touched ? "" : undefined} aria-hidden={touched}>
          {coarse
            ? "Drag to look around, tap a window"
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
