import type { PublicMoment } from "@/server/moments/dto";
import { formatCycleDate } from "@/shared/time/format";
import { RELEASE_TIME_LABEL } from "@/shared/time/cycle";
import { ReportDialog } from "@/features/reports/ReportDialog";
import { TextLink } from "@/ui/TextLink/TextLink";
import { TrackView, TrackWhenSeen } from "@/shared/analytics/TrackOnView";
import styles from "./MomentReader.module.css";

const sourceLabel: Record<PublicMoment["source"], string | null> = {
  submission: null,
  editorial: "Editorial story",
  fiction: "Fiction",
};

type MomentReaderProps = { moment: PublicMoment; isCurrent: boolean };

/** The calm reading surface (02 §6, 03 §7). The story is the hero. */
export function MomentReader({ moment, isCurrent }: MomentReaderProps) {
  const date = formatCycleDate(moment.cycleDate);
  const paragraphs = moment.body.split(/\n{2,}/);
  const label = sourceLabel[moment.source];
  return (
    <article className={styles.reader} aria-labelledby="moment-title">
      <header className={styles.header}>
        <p className={styles.eyebrow}>
          {isCurrent ? "Today\u2019s window" : "From the archive"}
          {label ? <span className={styles.label}> · {label}</span> : null}
        </p>
        <h1 id="moment-title" className={styles.title} tabIndex={-1}>
          {moment.title ?? `A moment from ${date}`}
        </h1>
        <p className={styles.meta}>
          Opened{" "}
          <time dateTime={moment.releasedAt}>
            {date}, {RELEASE_TIME_LABEL}
          </time>
          {isCurrent ? ", for everyone in the world." : "."}
        </p>
      </header>
      <div className={styles.body}>
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
        <TrackWhenSeen event={{ name: "reader_completed", cycleDate: moment.cycleDate }} />
      </div>
      <TrackView
        event={{ name: "window_opened", cycleDate: moment.cycleDate, current: isCurrent }}
      />
      <footer className={styles.footer}>
        {/* CP63 (D91): today's window has a room behind it; its page is this moment. */}
        {isCurrent ? (
          <TextLink href={`/m/${moment.cycleDate}/inside`}>Step inside the room</TextLink>
        ) : null}
        <TextLink href="/">Return to the building</TextLink>
        {!isCurrent ? <TextLink href="/archive">Back to the archive</TextLink> : null}
        <span className={styles.report}>
          <ReportDialog
            targetType="moment"
            targetId={moment.cycleDate}
            label="Report this moment"
          />
        </span>
      </footer>
    </article>
  );
}
