"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { visit } from "@/scene/interaction/visit";
import { LOCKED_SPACES, type RoomId } from "@content/world/stage";
import { stairStops } from "./floors";
import { useWorld } from "./world";
import styles from "./RoomControls.module.css";

const STOPS = stairStops();
const top = () => window.scrollTo(0, 0);

/**
 * The stairwell's floor picker (07 §4, §8; CP43): up and down the building without
 * going outside. Other spaces are links (the director fades from room to room); the
 * stairwell's own landings are standpoints, offered while the 3D stairwell is shown.
 * Without WebGL the links remain, so every floor is reachable by keyboard.
 * CP48: on a narrow portrait screen the list folds behind a "Floors" button, so it no
 * longer covers the stairwell; wider screens always show it (the button is hidden).
 */
export function FloorPicker() {
  const v = useSyncExternalStore(visit.subscribe, visit.get, visit.server);
  const inside = v.wanted === "stairwell" && v.room === "stairwell" && v.phase === "inside";
  const { unlocked } = useWorld();
  const [open, setOpen] = useState(false);
  const list = useId();
  // CP44: a hidden space joins the floors only once the clue chain has opened it.
  const closed = (href: string) => {
    const id = href.slice("/room/".length) as RoomId;
    return LOCKED_SPACES.has(id) && !unlocked.has(id);
  };
  return (
    <nav aria-label="Floors">
      <button
        type="button"
        className={`${styles.stand} ${styles.floorToggle}`}
        aria-expanded={open}
        aria-controls={list}
        onClick={() => setOpen((o) => !o)}
      >
        Floors
      </button>
      <ol id={list} className={styles.floors} data-open={open}>
        {STOPS.map((s) => {
          const text = `${s.name} · ${s.label}`;
          if ("href" in s) {
            if (closed(s.href)) return null;
            return (
              <li key={s.floor}>
                <Link href={s.href} className={styles.stand} onClick={top}>
                  {text}
                </Link>
              </li>
            );
          }
          if (!inside) return null;
          return (
            <li key={s.floor}>
              <button
                type="button"
                className={styles.stand}
                aria-pressed={v.standpoint === s.standpoint}
                onClick={() => visit.go(s.standpoint)}
              >
                {text}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
