"use client";

import { useEffect, useSyncExternalStore } from "react";
import { sequence } from "@/scene/interaction/sequence";
import { visit } from "@/scene/interaction/visit";
import type { RoomId } from "@content/world/stage";
import type { Phase } from "@/scene/timelines/beats";
import styles from "./reader-stub.module.css";

declare global {
  interface Window {
    /** Lab/e2e only: the opening sequence's phase and a select hook. */
    __scenePhase?: Phase;
    __selectWindow?: () => void;
    /** Every phase change, in order (logged synchronously from the store). */
    __phaseLog?: Phase[];
    /** CP39 (lab only): ask for a room visit, and read its phase. */
    __wantRoom?: (id: RoomId | null) => void;
    __visitPhase?: () => string;
  }
}

/**
 * CP09 temporary reader stub (plain DOM) to verify the hand-off timing. The real
 * reader (CP15) replaces it. The DOM button is the keyboard/screen-reader route to
 * the current window; the canvas itself is aria-hidden.
 */
export function ReaderStub() {
  const { phase } = useSyncExternalStore(sequence.subscribe, sequence.get, sequence.get);
  const reading = phase === "reading";
  useEffect(() => {
    window.__scenePhase = phase;
  }, [phase]);
  useEffect(() => {
    window.__selectWindow = sequence.select;
    window.__wantRoom = visit.want;
    window.__visitPhase = () => visit.get().phase;
    window.__phaseLog = [sequence.get().phase];
    const unlog = sequence.subscribe(() => {
      const log = window.__phaseLog ?? [];
      const p = sequence.get().phase;
      if (log[log.length - 1] !== p) log.push(p);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") sequence.back();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlog();
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <>
      <div
        className={styles.scrim}
        data-on={phase === "reading" || phase === "returning" ? "" : undefined}
      />
      {phase === "idle" ? (
        <button type="button" className={styles.open} onClick={sequence.select}>
          Open tonight&rsquo;s window
        </button>
      ) : null}
      <article
        className={styles.reader}
        data-on={reading ? "" : undefined}
        aria-hidden={!reading}
        data-testid="reader-stub"
      >
        <h1 className={styles.title}>Reader stub</h1>
        <p className={styles.meta}>Phase: {phase}</p>
        <p>The story is read here. This placeholder only checks the hand-off timing.</p>
        <button type="button" onClick={sequence.back} tabIndex={reading ? 0 : -1}>
          Back to the building
        </button>
      </article>
    </>
  );
}
