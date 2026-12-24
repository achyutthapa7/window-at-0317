"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { DOORS } from "@content/world/doors";
import { FICTION_LABEL } from "@content/world/spaces";
import type { RoomId } from "@content/world/stage";
import { useWorld } from "./world";
import styles from "./LockedGate.module.css";

/**
 * A space the clue chain has not opened on this device (07 §5 step 6, CP44): its
 * address shows only the locked door and the way back. Progress is device-only, so
 * the server always renders the closed door; the room appears after hydration.
 */
export function LockedGate({ space, children }: { space: RoomId; children: ReactNode }) {
  const w = useWorld();
  const door = DOORS[space];
  if (!door || w.unlocked.has(space)) return children;
  return (
    <section className={styles.locked} aria-labelledby="locked-title">
      <p className={styles.label}>{FICTION_LABEL}</p>
      <h1 id="locked-title" className={styles.title}>
        {door.locked.title}
      </h1>
      <p>{door.locked.body}</p>
      <Link
        href={`/room/${door.from}`}
        className={styles.back}
        onClick={() => window.scrollTo(0, 0)}
      >
        {door.locked.back}
      </Link>
    </section>
  );
}
