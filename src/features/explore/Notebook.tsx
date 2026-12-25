"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DISCOVERIES } from "@content/world/discoveries";
import { contentOf } from "@content/world/echoes";
import { FICTION_LABEL, SPACES } from "@content/world/spaces";
import { isRoomId } from "@content/world/stage";
import { explored, notebook } from "@/world/discovery";
import { Dialog } from "@/ui/Dialog/Dialog";
import { useWorld } from "./world";
import styles from "./Notebook.module.css";

const spaceName = (id: string) => (isRoomId(id) ? SPACES[id].title : id);

/**
 * The notebook (07 §5, CP40): "Things you noticed", by space, in the order you found
 * them, to re-read. `?notebook` opens it (URL is truth). The button appears after the
 * first discovery. No totals, no percentages, no badges.
 */
export function Notebook() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { progress, context, unlocked } = useWorld();
  const open = params.has("notebook");
  const groups = notebook(DISCOVERIES, progress);
  // CP54: the rooms you have been in, by name, in the order you first went in (no count).
  const rooms = explored(progress).filter(isRoomId);
  const opened = [...unlocked].filter(isRoomId);
  const close = () => {
    const rest = new URLSearchParams(params);
    rest.delete("notebook");
    const q = rest.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  return (
    <>
      {groups.length > 0 && !open ? (
        <button
          type="button"
          className={styles.open}
          onClick={() => router.push(`${pathname}?notebook`, { scroll: false })}
        >
          Notebook
        </button>
      ) : null}
      <Dialog
        open={open}
        onClose={close}
        title="Things you noticed"
        description={`${FICTION_LABEL}. Kept on this device only.`}
      >
        {rooms.length > 0 ? (
          <p className={styles.rooms}>
            <span className={styles.roomsLabel}>Rooms you have been in: </span>
            {rooms.map(spaceName).join(", ")}.
          </p>
        ) : null}
        {opened.length > 0 ? (
          <p className={styles.rooms}>
            <span className={styles.roomsLabel}>Rooms you have opened: </span>
            {opened.map(spaceName).join(", ")}.
          </p>
        ) : null}
        {groups.length === 0 ? (
          <p className={styles.empty}>You haven&apos;t noticed anything yet.</p>
        ) : (
          groups.map((g) => (
            <section key={g.space} className={styles.space} aria-labelledby={`nb-${g.space}`}>
              <h3 id={`nb-${g.space}`} className={styles.spaceTitle}>
                {spaceName(g.space)}
              </h3>
              {g.items.map((d) => (
                <article key={d.id} className={styles.item}>
                  <h4 className={styles.itemTitle}>{contentOf(d, context).title}</h4>
                  <p>{contentOf(d, context).body}</p>
                </article>
              ))}
            </section>
          ))
        )}
      </Dialog>
    </>
  );
}
