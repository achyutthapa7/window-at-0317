"use client";

import type { ReactNode } from "react";
import { entrances } from "@/scene/interaction/entrances";
import { isRoomId } from "@content/world/stage";
import { TextLink } from "@/ui/TextLink/TextLink";

/**
 * A link into a room (CP39). The home list sits below the fold on short screens and
 * the shared layout keeps the scroll offset, so the room page starts at the top.
 * CP50 (brief §2): with `point`, hovering or focusing the link warms the room's window
 * in the building (the directory on the home page).
 */
export function RoomLink({
  slug,
  children,
  point = false,
}: {
  slug: string;
  children: ReactNode;
  point?: boolean;
}) {
  const at = (on: boolean) => () => {
    if (point && isRoomId(slug)) entrances.pointAt(on ? slug : null);
  };
  return (
    <TextLink
      href={`/room/${slug}`}
      onClick={() => {
        entrances.pointAt(null);
        window.scrollTo(0, 0);
      }}
      onPointerEnter={at(true)}
      onPointerLeave={at(false)}
      onFocus={at(true)}
      onBlur={at(false)}
    >
      {children}
    </TextLink>
  );
}
