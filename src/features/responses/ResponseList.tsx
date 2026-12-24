"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicResponse, ResponsePage } from "@/server/responses/dto";
import { ReportDialog } from "@/features/reports/ReportDialog";
import { track } from "@/shared/analytics/track";
import { Button } from "@/ui/Button/Button";
import { LiveRegion } from "@/ui/LiveRegion/LiveRegion";
import styles from "./responses.module.css";

type ResponseListProps = { cycleDate: string; initial: ResponsePage };

/**
 * A curated few, revealed one at a time (03 §8): no counts, no ranking, no
 * avatars or names, never everything at once.
 */
export function ResponseList({ cycleDate, initial }: ResponseListProps) {
  const [items, setItems] = useState<PublicResponse[]>(initial.responses);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [announcement, setAnnouncement] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const focusNewest = useRef(false);

  // Move focus to the newly revealed response after it is committed (the button may be gone).
  useEffect(() => {
    if (!focusNewest.current) return;
    focusNewest.current = false;
    const last = listRef.current?.lastElementChild;
    if (last instanceof HTMLElement) last.focus();
  }, [items]);

  async function revealAnother() {
    setState("loading");
    try {
      const res = await fetch(`/api/moments/${cycleDate}/responses?offset=${items.length}&limit=1`);
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as ResponsePage;
      focusNewest.current = true;
      setItems((current) => [...current, ...page.responses]);
      setHasMore(page.hasMore);
      setState("idle");
      setAnnouncement("Another response is shown.");
      track({ name: "response_revealed", cycleDate });
    } catch {
      setState("error");
    }
  }

  if (items.length === 0) {
    return (
      <p className={styles.empty}>
        No responses are shown here yet. The window keeps its quiet for now.
      </p>
    );
  }

  return (
    <>
      <ol className={styles.list} ref={listRef}>
        {items.map((item) => (
          <li key={item.id} className={styles.item} tabIndex={-1}>
            <blockquote>
              {item.body.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </blockquote>
            <ReportDialog targetType="response" targetId={item.id} label="Report this response" />
          </li>
        ))}
      </ol>
      {hasMore ? (
        <div>
          <Button onClick={revealAnother} disabled={state === "loading"}>
            {state === "loading" ? "Opening…" : "Reveal another response"}
          </Button>
        </div>
      ) : null}
      {state === "error" ? (
        <p role="alert" className={styles.error}>
          We could not reveal another response. Please try again.
        </p>
      ) : null}
      <LiveRegion message={announcement} />
    </>
  );
}
