"use client";

import { useEffect, useRef } from "react";
import type { AnalyticsEvent } from "./events";
import { track } from "./track";
import { useTrack } from "./useTrack";

/** Sends one event when it is rendered (CP33), for server components such as the reader. */
export function TrackView({ event }: { event: AnalyticsEvent }) {
  useTrack(event);
  return null;
}

/**
 * Sends one event when the reader reaches this point (CP33, `reader_completed`): an
 * empty marker watched with IntersectionObserver, hidden from assistive technology.
 */
export function TrackWhenSeen({ event }: { event: AnalyticsEvent }) {
  const ref = useRef<HTMLSpanElement>(null);
  const key = JSON.stringify(event);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      track(JSON.parse(key) as AnalyticsEvent);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [key]);
  return <span ref={ref} aria-hidden="true" style={{ display: "block", height: 1 }} />;
}
