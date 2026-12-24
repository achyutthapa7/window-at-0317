"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { RoomCamera } from "@/scene/camera/RoomCamera";
import { visit } from "@/scene/interaction/visit";
import { createVisitDirector } from "@/scene/timelines/visit";
import type { RoomWindow } from "@/scene/building/Building";

type Props = { roomWindow: RoomWindow | null; still: boolean };
const roomOf = () => visit.get().room;

/** Runs room visits (CP39): the enter/exit director and, inside, the room camera. */
export function VisitDirector({ roomWindow, still }: Props) {
  const latest = useRef(roomWindow);
  const director = useRef<ReturnType<typeof createVisitDirector> | null>(null);
  useEffect(() => {
    latest.current = roomWindow;
    director.current?.poke(); // a wish may have waited for the building to load
  }, [roomWindow]);
  useEffect(() => {
    const d = createVisitDirector(still, () => latest.current?.frame ?? null);
    director.current = d;
    return () => {
      director.current = null;
      d.dispose();
    };
  }, [still]);
  const room = useSyncExternalStore(visit.subscribe, roomOf, roomOf);
  return room && roomWindow ? (
    <RoomCamera id={room} matrix={roomWindow.matrix} still={still} />
  ) : null;
}
