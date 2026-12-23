import { publicEnv } from "@/shared/env";
import manifest from "./posters.manifest.json";

/** Posters (art/scripts/render_posters.mjs): hashed AVIF/WebP + slot rectangles. */
export type PosterFrame = "desktop" | "portrait";
type Source = { width: number; url: string };
type Frame = {
  width: number;
  height: number;
  sources: { avif: Source[]; webp: Source[] };
  /** [left, top, width, height], 0..1 (JSON arrays: checked in slotRect). */
  slots: Record<string, number[]>;
};

const base = publicEnv.NEXT_PUBLIC_ASSET_BASE_URL;
const frames = manifest as Record<PosterFrame, Frame>;

export const srcSet = (frame: PosterFrame, fmt: "avif" | "webp") =>
  frames[frame].sources[fmt].map((s) => `${base}/${s.url} ${s.width}w`).join(", ");

export const fallbackSrc = (frame: PosterFrame) => {
  const list = frames[frame].sources.webp;
  return `${base}/${list[Math.min(1, list.length - 1)]!.url}`;
};

export const posterSize = (frame: PosterFrame) => ({
  width: frames[frame].width,
  height: frames[frame].height,
});

/** The slot's opening in poster space (0..1, top-left origin), or null off-frame. */
export function slotRect(
  frame: PosterFrame,
  slot: string,
): [number, number, number, number] | null {
  const r = frames[frame].slots[slot];
  if (!r || r.length !== 4) return null;
  return [r[0]!, r[1]!, r[2]!, r[3]!];
}
