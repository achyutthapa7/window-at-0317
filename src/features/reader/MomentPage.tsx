"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PublicMoment } from "@/server/moments/dto";
import { sound } from "@/features/sound/sound";
import { roomWorld } from "@/scene/interaction/roomWorld";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "./MomentPage.module.css";

/** The moment as an object in its room (art/scripts/kit/roommoment.py). */
const NODE = "interactive_moment";
const SOURCE: Record<PublicMoment["source"], string | null> = {
  submission: null,
  editorial: "Editorial story",
  fiction: "Fiction",
};

type Props = Pick<PublicMoment, "cycleDate" | "title" | "body" | "source">;

/**
 * CP63 (D91): the page on the table. A button (the keyboard and no-WebGL route) or a
 * tap on the page in the 3D room unfolds today's moment, in the DOM, never in the
 * scene; the camera leans toward the page while it is open. Its own page keeps the
 * responses and the report link.
 */
export function MomentPage({ cycleDate, title, body, source }: Props) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const label = SOURCE[source];
  useEffect(() => {
    roomWorld.publish({}, [NODE]);
    sound.enter("moment"); // CP64: the room's bed, while sound is on
    const off = roomWorld.onPick((node) => node === NODE && setOpen(true));
    return () => {
      off();
      sound.enter(null);
      roomWorld.publish({}, []);
      roomWorld.focus(null);
    };
  }, []);
  useEffect(() => {
    roomWorld.focus(open ? NODE : null);
    if (open) heading.current?.focus();
  }, [open]);
  return (
    <section className={styles.page} aria-label="The page on the table">
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
      >
        The page on the table
      </button>
      <div id={panel} className={styles.panel} hidden={!open}>
        <p className={styles.eyebrow}>
          Today&apos;s window{label ? <span> · {label}</span> : null}
        </p>
        <h2 ref={heading} tabIndex={-1} className={styles.title}>
          {title ?? "A moment from today"}
        </h2>
        <div className={styles.body}>
          {body.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <TextLink href={`/m/${cycleDate}`}>Back to the window, and the responses</TextLink>
      </div>
    </section>
  );
}
