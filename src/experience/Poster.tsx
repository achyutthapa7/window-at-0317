import type { ReactNode } from "react";
import { fallbackSrc, posterSize, srcSet } from "./posters";
import styles from "./Poster.module.css";

/**
 * The night poster: the exact establishing frame the scene fades in from (CP11). It
 * is the first-paint (LCP) image: server-rendered, high fetch priority, AVIF → WebP.
 * The box reproduces `object-fit: cover` so overlays (the static hotspot) can be
 * placed in poster space. Decorative: the stage it sits in is aria-hidden.
 */
export function Poster({ faded = false, children }: { faded?: boolean; children?: ReactNode }) {
  const { width, height } = posterSize("desktop");
  return (
    <div className={styles.cover} data-faded={faded ? "" : undefined} data-testid="poster">
      <picture>
        <source
          media={PORTRAIT}
          type="image/avif"
          srcSet={srcSet("portrait", "avif")}
          sizes={SIZES_PORTRAIT}
        />
        <source
          media={PORTRAIT}
          type="image/webp"
          srcSet={srcSet("portrait", "webp")}
          sizes={SIZES_PORTRAIT}
        />
        <source type="image/avif" srcSet={srcSet("desktop", "avif")} sizes={SIZES_DESKTOP} />
        <source type="image/webp" srcSet={srcSet("desktop", "webp")} sizes={SIZES_DESKTOP} />
        <img
          className={styles.image}
          src={fallbackSrc("desktop")}
          width={width}
          height={height}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      {children}
    </div>
  );
}

/** Same breakpoint as the camera's portrait shot set (aspect < 1). */
const PORTRAIT = "(max-aspect-ratio: 999/1000)";
/** The cover box is wider than the viewport when the viewport is taller than 16:9. */
const SIZES_DESKTOP = "max(100vw, 177.78vh)";
const SIZES_PORTRAIT = "max(100vw, 46.2vh)";
