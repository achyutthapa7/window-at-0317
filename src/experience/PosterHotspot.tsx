import { slotRect } from "./posters";
import styles from "./PosterHotspot.module.css";

type Props = { slot: string; href?: string; onSelect?: () => void };

/**
 * Static tier (no WebGL): the current window, lit on the poster as a warm glow placed
 * from the poster's recorded slot rectangles (CP11). A pointer convenience: the
 * accessible route is the content layer's "Open the window" link, so this one is
 * out of the tab order and hidden from assistive technology (the stage is too).
 */
export function PosterHotspot({ slot, href, onSelect }: Props) {
  return (
    <>
      {(["desktop", "portrait"] as const).map((frame) => {
        const r = slotRect(frame, slot);
        if (!r) return null;
        const style = {
          left: `${r[0] * 100}%`,
          top: `${r[1] * 100}%`,
          width: `${r[2] * 100}%`,
          height: `${r[3] * 100}%`,
        };
        return (
          <a
            key={frame}
            className={`${styles.hotspot} ${styles[frame]}`}
            style={style}
            href={href ?? "#"}
            tabIndex={-1}
            aria-hidden="true"
            data-testid={`hotspot-${frame}`}
            onClick={(e) => {
              if (!onSelect) return;
              e.preventDefault();
              onSelect();
            }}
          />
        );
      })}
    </>
  );
}
