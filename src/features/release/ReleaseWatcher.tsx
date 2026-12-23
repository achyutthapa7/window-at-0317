"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LiveRegion } from "@/ui/LiveRegion/LiveRegion";
import { TextLink } from "@/ui/TextLink/TextLink";
import {
  backoffMs,
  clockOffset,
  formatCountdown,
  formatLocalTime,
  msUntil,
  releaseJitterMs,
} from "./watch";
import styles from "./ReleaseWatcher.module.css";

type ReleaseSnapshot = { cycleDate: string; nextReleaseAt: string; serverNow: string };

async function fetchRelease(): Promise<{ snapshot: ReleaseSnapshot; offset: number }> {
  const start = Date.now();
  const response = await fetch("/api/release/current", { cache: "no-store" });
  const end = Date.now();
  if (!response.ok) throw new Error(`release ${response.status}`);
  const snapshot = (await response.json()) as ReleaseSnapshot;
  return { snapshot, offset: clockOffset(Date.parse(snapshot.serverNow), start, end) };
}

/**
 * Keeps the canonical time visible, counts down using SERVER time, and performs the
 * 03:17 transition only after the server confirms a new cycle (01 §3, 03 §6).
 * A visitor who is reading is never pulled away; they get a quiet notice instead.
 */
export function ReleaseWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const [snapshot, setSnapshot] = useState<ReleaseSnapshot | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState<number | null>(null);
  const [newCycle, setNewCycle] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const known = useRef<string | null>(null);
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  // Initial state + refresh when the tab becomes visible again (sleep, background).
  useEffect(() => {
    let cancelled = false;
    const sync = async () => {
      try {
        const result = await fetchRelease();
        if (cancelled) return;
        setOffset(result.offset);
        setSnapshot(result.snapshot);
      } catch {
        /* Keep the last known state; the next tick retries. */
      }
    };
    void sync();
    const onVisible = () => document.visibilityState === "visible" && void sync();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Detect a cycle change confirmed by the server.
  useEffect(() => {
    if (!snapshot) return;
    if (known.current === null) {
      known.current = snapshot.cycleDate;
      return;
    }
    if (snapshot.cycleDate !== known.current) {
      known.current = snapshot.cycleDate;
      setAnnouncement("A new window has opened.");
      if (pathRef.current === "/") router.refresh();
      else setNewCycle(snapshot.cycleDate);
    }
  }, [snapshot, router]);

  // Wait for the next release by server time, then ask the server (with jitter/backoff).
  useEffect(() => {
    if (!snapshot) return;
    const target = Date.parse(snapshot.nextReleaseAt);
    const current = snapshot.cycleDate;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      try {
        const result = await fetchRelease();
        setOffset(result.offset);
        if (result.snapshot.cycleDate !== current) {
          setSnapshot(result.snapshot);
          return;
        }
      } catch {
        /* fall through to retry */
      }
      timer = setTimeout(check, backoffMs(attempt++));
    };
    const wait = Math.max(0, msUntil(target, offset, Date.now())) + releaseJitterMs();
    // Long waits are re-armed every 10 minutes so throttled background timers can't drift.
    timer = setTimeout(
      () => void (wait > 600_000 ? setSnapshot({ ...snapshot }) : check()),
      Math.min(wait, 600_000),
    );
    return () => clearTimeout(timer);
  }, [snapshot, offset]);

  // Display tick (client-only, avoids hydration mismatch).
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const target = snapshot ? Date.parse(snapshot.nextReleaseAt) : null;
  return (
    <div className={styles.watcher}>
      <p className={styles.clock}>
        Next window · <strong>03:17 UTC</strong>
        {target !== null && now !== null ? (
          <>
            {" "}
            · {formatCountdown(msUntil(target, offset, now))}
            <span className={styles.local}> ({formatLocalTime(target)} your local time)</span>
          </>
        ) : null}
      </p>
      {newCycle ? (
        <p className={styles.notice}>
          A new window has opened. <TextLink href={`/m/${newCycle}`}>Visit it</TextLink>
        </p>
      ) : null}
      <LiveRegion message={announcement} />
    </div>
  );
}
