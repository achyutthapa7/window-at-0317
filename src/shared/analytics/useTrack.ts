"use client";

import { useEffect, useRef } from "react";
import type { AnalyticsEvent } from "./events";
import { track } from "./track";

/**
 * Sends `event` once per mount (CP33), when it is not null. The same event is not sent
 * twice, also under React's development double effects; a different event is.
 */
export function useTrack(event: AnalyticsEvent | null): void {
  const key = event ? JSON.stringify(event) : null;
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (!key || sent.current === key) return;
    sent.current = key;
    track(JSON.parse(key) as AnalyticsEvent);
  }, [key]);
}
