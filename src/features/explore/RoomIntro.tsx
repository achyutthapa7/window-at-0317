"use client";

import { useId, useState } from "react";
import { useInRoom } from "./useInRoom";
import styles from "./RoomIntro.module.css";

/**
 * The room's description (CP50): open in simple view; inside the 3D room it folds
 * behind "About this room", so the text never covers the room unasked.
 */
export function RoomIntro({ room, text }: { room: string; text: string }) {
  const inRoom = useInRoom(room);
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!inRoom) return <p className={styles.intro}>{text}</p>;
  return (
    <div className={styles.fold}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        About this room
      </button>
      <p id={id} className={styles.intro} hidden={!open}>
        {text}
      </p>
    </div>
  );
}
