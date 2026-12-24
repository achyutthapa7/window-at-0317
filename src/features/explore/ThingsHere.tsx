"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { DISCOVERIES } from "@content/world/discoveries";
import { FICTION_LABEL } from "@content/world/spaces";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { availableIn, foundSet } from "@/world/discovery";
import type { Discovery } from "@/world/types";
import { useWorld, world } from "./world";
import styles from "./ThingsHere.module.css";

/** The node a toggle switches (its setState effect), if any. */
const toggleNode = (d: Discovery) => d.effects?.find((e) => e.type === "setState")?.node ?? null;

/**
 * "Things here" (07 §8, CP40): every thing you can notice in this room, as buttons.
 * It is the keyboard and no-WebGL twin of tapping in the 3D room; both run the same
 * effects. Only things you can notice now are listed (hidden ones appear when
 * revealed). No counts, no totals, no percentages (07 §5).
 */
export function ThingsHere({ room }: { room: string }) {
  const w = useWorld();
  const items = useMemo(
    () => availableIn(room, DISCOVERIES, w.progress, w.context),
    [room, w.progress, w.context],
  );
  const found = useMemo(() => foundSet(w.progress), [w.progress]);
  const [open, setOpen] = useState<string | null>(null);
  const panel = useId();
  const nodes = items.map((d) => d.node).join("|");

  const activate = (d: Discovery) => {
    const node = toggleNode(d);
    if (d.kind === "toggle" && node && found.has(d.id)) world.toggle(node, "on");
    else world.find(d.id);
    setOpen(d.id);
  };

  // Scene bridge: node states and the noticeable nodes go in; taps come back.
  useEffect(() => roomWorld.publish(w.states, nodes ? nodes.split("|") : []), [w.states, nodes]);
  useEffect(() => () => roomWorld.publish({}, []), []);
  useEffect(
    () =>
      roomWorld.onPick((node) => {
        const d = items.find((i) => i.node === node);
        if (d) activate(d);
      }),
    // activate closes over `found`; re-subscribe when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, found],
  );
  useEffect(
    () =>
      roomWorld.subscribe(() => {
        document.documentElement.style.cursor = roomWorld.get().hovered ? "pointer" : "";
      }),
    [],
  );

  const shown = items.find((d) => d.id === open) ?? null;
  return (
    <section className={styles.things} aria-labelledby={`${panel}-h`}>
      <h2 id={`${panel}-h`} className={styles.heading}>
        Things here
      </h2>
      <ul className={styles.list}>
        {items.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              className={styles.thing}
              aria-expanded={open === d.id}
              aria-controls={panel}
              data-noticed={found.has(d.id) ? "" : undefined}
              onClick={() => (open === d.id ? setOpen(null) : activate(d))}
            >
              {d.label}
            </button>
          </li>
        ))}
      </ul>
      <div id={panel} role="region" aria-live="polite" aria-label="What you noticed">
        {shown ? (
          <article className={styles.panel}>
            <p className={styles.fiction}>{FICTION_LABEL}</p>
            <h3 className={styles.title}>{shown.content.title}</h3>
            <p>{shown.content.body}</p>
            <button type="button" className={styles.close} onClick={() => setOpen(null)}>
              Close
            </button>
          </article>
        ) : null}
      </div>
    </section>
  );
}
