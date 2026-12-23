import { readCurrentRelease } from "@/server/queries";
import { toPreview } from "@/server/moments/dto";
import { RELEASE_TIME_LABEL } from "@/shared/time/cycle";
import { formatCycleDate } from "@/shared/time/format";
import { NoScriptNotice } from "@/ui/NoScript/NoScript";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "./CurrentWindow.module.css";

/** Today's window: the one entry point to the shared moment (Flow A, 03 §4). */
export async function CurrentWindow() {
  let state;
  try {
    state = await readCurrentRelease();
  } catch {
    // 03 §13: never guess the daily moment; show a clear retry state.
    return (
      <div className={styles.window} role="status">
        <p className={styles.label}>The building is out of reach</p>
        <p>We could not load today&apos;s window. Please try again in a moment.</p>
        <TextLink href="/">Try again</TextLink>
      </div>
    );
  }

  if (state.state === "holding") {
    return (
      <div className={styles.window}>
        <p className={styles.label}>{formatCycleDate(state.cycleDate)}</p>
        <p className={styles.title}>The window stays closed tonight.</p>
        <p>It will open again at {RELEASE_TIME_LABEL}.</p>
      </div>
    );
  }

  const { moment } = state;
  return (
    <div className={styles.window}>
      <p className={styles.label}>
        Today&apos;s window · opened {formatCycleDate(moment.cycleDate)}, {RELEASE_TIME_LABEL}
      </p>
      <p className={styles.title}>{toPreview(moment.title, moment.body)}</p>
      <TextLink href={`/m/${moment.cycleDate}`}>Open the window</TextLink>
    </div>
  );
}

export function CurrentWindowFallback() {
  return (
    <div className={styles.window} aria-busy="true">
      <p className={styles.label}>Finding today&apos;s window…</p>
      <NoScriptNotice />
    </div>
  );
}
