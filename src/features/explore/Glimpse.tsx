"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { GLIMPSES } from "@content/world/glimpses";
import { FICTION_LABEL } from "@content/world/spaces";
import { GLIMPSE_IDS } from "@content/world/windows";
import { glimpse } from "@/scene/interaction/glimpse";
import styles from "./Glimpse.module.css";

const SERVER = glimpse.server();

/**
 * CP58 (tier B, D87): what you see through one of the building's other windows. With
 * the live scene the camera is at the glass when this shows; without it (simple view,
 * no WebGL) it shows at once. Escape or "Step back" returns the camera to where it was.
 * Fiction, labelled as such (CLAUDE.md invariant). Mounted once, in the layout.
 */
export function GlimpsePanel() {
  const { id, phase } = useSyncExternalStore(glimpse.subscribe, glimpse.get, () => SERVER);
  const heading = useRef<HTMLHeadingElement>(null);
  const there = id !== null && phase === "there";
  const open = phase !== "closed";
  useEffect(() => {
    const root = document.documentElement;
    if (open) root.dataset.glimpse = "";
    else delete root.dataset.glimpse;
  }, [open]);
  useEffect(() => {
    if (!there) return;
    heading.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") glimpse.close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [there]);
  if (!there) return null;
  const g = GLIMPSES[id];
  return (
    <section className={styles.panel} aria-labelledby="glimpse-title">
      <p className={styles.fiction}>{FICTION_LABEL}</p>
      <h2 id="glimpse-title" className={styles.title} ref={heading} tabIndex={-1}>
        {g.title}
      </h2>
      <p className={styles.body}>{g.body}</p>
      <button type="button" className={styles.back} onClick={glimpse.close}>
        Step back
      </button>
    </section>
  );
}

/**
 * The keyboard and screen-reader route to the glimpses (DOM twins, CLAUDE.md): the same
 * windows as in the building, by what can be seen in them, never by number.
 */
export function GlimpseList() {
  return (
    <ul className={styles.list}>
      {GLIMPSE_IDS.map((id) => (
        <li key={id}>
          <button type="button" className={styles.item} onClick={() => glimpse.open(id)}>
            {GLIMPSES[id].title}
          </button>
        </li>
      ))}
    </ul>
  );
}
