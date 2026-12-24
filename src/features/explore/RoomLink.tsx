"use client";

import type { ReactNode } from "react";
import { TextLink } from "@/ui/TextLink/TextLink";

/**
 * A link into a room (CP39). The home list sits below the fold on short screens and
 * the shared layout keeps the scroll offset, so the room page starts at the top.
 */
export function RoomLink({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <TextLink href={`/room/${slug}`} onClick={() => window.scrollTo(0, 0)}>
      {children}
    </TextLink>
  );
}
