import styles from "../VisuallyHidden/VisuallyHidden.module.css";

type LiveRegionProps = {
  /** Current announcement. Change it to announce; empty string announces nothing. */
  message: string;
  politeness?: "polite" | "assertive";
};

/**
 * Screen-reader announcement region (release transitions, form confirmations).
 * Keep it mounted; only change `message`.
 */
export function LiveRegion({ message, politeness = "polite" }: LiveRegionProps) {
  return (
    <div className={styles.hidden} role="status" aria-live={politeness} aria-atomic="true">
      {message}
    </div>
  );
}
