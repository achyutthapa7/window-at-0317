"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { sequence } from "@/scene/interaction/sequence";
import { initial, transition, viewFor, wantsOpen } from "./machine";

/**
 * Drives the persistent scene from the URL (CP14): entering the current moment's
 * reader opens the hero window; leaving it (link, back/forward) returns the camera.
 * The scene never remounts on navigation, because the shell lives in the layout.
 */
export function useRouteSync(currentDate: string | null, ready: boolean) {
  const pathname = usePathname();
  const state = useRef(initial(pathname));
  const open = useRef(false);

  useEffect(() => {
    state.current = transition(state.current, { type: "route", view: viewFor(pathname) });
    if (!ready) return;
    const want = wantsOpen(state.current, pathname, currentDate);
    if (want === open.current) return;
    open.current = want;
    if (want) sequence.select();
    else sequence.back();
  }, [pathname, currentDate, ready]);
}
