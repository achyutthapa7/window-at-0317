import type { CycleDate } from "@/shared/time/cycle";

/**
 * Public shape of a published moment. Built ONLY by `toPublicMoment`, which copies
 * an explicit allow-list of fields; internal fields (original text, hashes, notes,
 * statuses, ids) can never leak by adding a column.
 */
export type PublicMoment = {
  cycleDate: CycleDate;
  title: string | null;
  body: string;
  /** "submission" = a visitor's moment; others are labeled in the UI (04 §9). */
  source: "submission" | "editorial" | "fiction";
  windowSlot: string;
  releasedAt: string;
};

export type PublishedRow = {
  cycleDate: string;
  releaseAt: Date;
  windowSlot: string;
  title: string | null;
  body: string;
  source: "submission" | "editorial" | "fiction";
};

export function toPublicMoment(row: PublishedRow): PublicMoment {
  return {
    cycleDate: row.cycleDate,
    title: row.title,
    body: row.body,
    source: row.source,
    windowSlot: row.windowSlot,
    releasedAt: row.releaseAt.toISOString(),
  };
}

/** Archive entry: date, window and a short preview only. */
export type ArchiveEntry = {
  cycleDate: CycleDate;
  windowSlot: string;
  preview: string;
  source: PublicMoment["source"];
};

const PREVIEW_CHARS = 90;

export function toPreview(title: string | null, body: string): string {
  if (title) return title;
  const flat = body.replace(/\s+/g, " ").trim();
  if (flat.length <= PREVIEW_CHARS) return flat;
  const cut = flat.slice(0, PREVIEW_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 40 ? lastSpace : PREVIEW_CHARS)}…`;
}
