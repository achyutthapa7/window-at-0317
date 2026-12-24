"use client";

import type { ReactNode } from "react";
import { highlight } from "@/scene/interaction/highlight";

type Props = { slot: string; className?: string; children: ReactNode };

/** An archive entry that highlights its window in the building on focus or hover. */
export function ArchiveItem({ slot, className, children }: Props) {
  const on = () => highlight.set(slot);
  const off = () => highlight.get() === slot && highlight.set(null);
  return (
    <li className={className} onFocus={on} onBlur={off} onMouseEnter={on} onMouseLeave={off}>
      {children}
    </li>
  );
}
