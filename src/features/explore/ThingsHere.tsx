"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { DISCOVERIES } from "@content/world/discoveries";
import { doorOf } from "@content/world/doors";
import { contentOf } from "@content/world/echoes";
import { FICTION_LABEL } from "@content/world/spaces";
import { RoomLink } from "./RoomLink";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { availableIn, foundSet, lockedIn } from "@/world/discovery";
import { playSound, sound } from "@/features/sound/sound";
import type { Discovery } from "@/world/types";
import { useWorld, world } from "./world";
import { useInRoom } from "./useInRoom";
import styles from "./ThingsHere.module.css";

/** The node a toggle switches and the state it sets (its setState effect), if any. */
function toggleOf(d: Discovery): { node: string; state: string } | null {
  const e = d.effects?.find((x) => x.type === "setState");
  return e?.type === "setState" ? { node: e.node, state: e.state } : null;
}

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
  // CP54: things still shut (a locked box) are listed and say what stops them.
  const locked = useMemo(
    () => lockedIn(room, DISCOVERIES, w.progress, w.context),
    [room, w.progress, w.context],
  );
  useEffect(() => world.visit(room), [room]);
  useEffect(() => {
    sound.enter(room);
    return () => sound.enter(null);
  }, [room]);
  const [open, setOpen] = useState<string | null>(null);
  const panel = useId();
  // CP50: inside the 3D room the list folds behind a button; what you noticed still shows.
  const inRoom = useInRoom(room);
  const [listOpen, setListOpen] = useState(false);
  const list = `${panel}-list`;
  useEffect(() => {
    const root = document.documentElement;
    if (inRoom) root.dataset.inRoom = "";
    else delete root.dataset.inRoom;
    return () => {
      delete root.dataset.inRoom;
    };
  }, [inRoom]);
  const nodes = items.map((d) => d.node).join("|");

  const activate = (d: Discovery, pan = 0) => {
    const t = toggleOf(d);
    const again = (d.kind === "toggle" || d.kind === "open") && t && found.has(d.id);
    if (locked.has(d.id)) setOpen(d.id);
    else if (again) world.toggle(t.node, t.state, d.kind === "open" ? "closed" : "off");
    else world.find(d.id);
    // CP54: a sound plays only if the visitor turned sound on; its words always show.
    if (d.sound && !locked.has(d.id)) playSound(d.sound, pan);
    setOpen(d.id);
  };

  // Scene bridge: node states and the noticeable nodes go in; taps come back.
  useEffect(() => roomWorld.publish(w.states, nodes ? nodes.split("|") : []), [w.states, nodes]);
  useEffect(() => () => roomWorld.publish({}, []), []);
  // CP51: the camera leans toward the thing whose panel is open (inspectPose.ts).
  const focused = items.find((d) => d.id === open)?.node ?? null;
  useEffect(() => roomWorld.focus(focused), [focused]);
  useEffect(() => () => roomWorld.focus(null), []);
  useEffect(
    () =>
      roomWorld.onPick((node, at) => {
        const d = items.find((i) => i.node === node);
        if (d) activate(d, at?.x ?? 0);
      }),
    // activate closes over `found`; re-subscribe when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, found, locked],
  );
  useEffect(
    () =>
      roomWorld.subscribe(() => {
        document.documentElement.style.cursor = roomWorld.get().hovered ? "pointer" : "";
      }),
    [],
  );

  const shown = items.find((d) => d.id === open) ?? null;
  // CP44: a door the clue chain has opened offers the way in from its own panel.
  const door = shown ? doorOf(shown.id) : null;
  const way = door && w.unlocked.has(door.space) ? door : null;
  return (
    <section className={styles.things} aria-labelledby={`${panel}-h`}>
      <h2 id={`${panel}-h`} className={inRoom ? styles.hidden : styles.heading}>
        Things here
      </h2>
      {inRoom ? (
        <button
          type="button"
          className={styles.fold}
          aria-expanded={listOpen}
          aria-controls={list}
          onClick={() => setListOpen((o) => !o)}
        >
          Things here
        </button>
      ) : null}
      <ul id={list} className={styles.list} hidden={inRoom && !listOpen}>
        {items.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              className={styles.thing}
              aria-expanded={open === d.id}
              aria-controls={panel}
              data-noticed={found.has(d.id) ? "" : undefined}
              data-locked={locked.has(d.id) ? "" : undefined}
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
            <h3 className={styles.title}>
              {locked.has(shown.id) ? shown.label : contentOf(shown, w.context).title}
            </h3>
            {locked.has(shown.id) && shown.locked ? (
              <p>{shown.locked.body}</p>
            ) : (
              <p>{contentOf(shown, w.context).body}</p>
            )}
            {way ? (
              <>
                <p>{way.door.opened}</p>
                <p>
                  <RoomLink slug={way.space}>{way.door.enter}</RoomLink>
                </p>
              </>
            ) : null}
            <button type="button" className={styles.close} onClick={() => setOpen(null)}>
              Close
            </button>
          </article>
        ) : null}
      </div>
    </section>
  );
}
