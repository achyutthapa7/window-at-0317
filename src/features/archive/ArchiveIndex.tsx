import { NoScriptNotice } from "@/ui/NoScript/NoScript";
import { readArchive } from "@/server/queries";
import type { ArchiveEntry } from "@/server/moments/dto";
import { formatCycleDate } from "@/shared/time/format";
import { TextLink } from "@/ui/TextLink/TextLink";
import { ArchiveItem } from "./ArchiveItem";
import styles from "./ArchiveIndex.module.css";

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function groupByMonth(entries: ArchiveEntry[]): Array<[string, ArchiveEntry[]]> {
  const groups = new Map<string, ArchiveEntry[]>();
  for (const entry of entries) {
    const month = monthFormat.format(new Date(`${entry.cycleDate}T12:00:00Z`));
    groups.set(month, [...(groups.get(month) ?? []), entry]);
  }
  return [...groups];
}

/**
 * The building's history as an accessible, chronological list: the DOM twin of the
 * archived windows (architecture §3.6). It is also the archive on the static tier and
 * when WebGL is unavailable. Previews only; never full text.
 */
export async function ArchiveIndex() {
  let entries: ArchiveEntry[];
  try {
    entries = await readArchive();
  } catch {
    return (
      <p role="status" className={styles.empty}>
        The archive could not be loaded. Please try again in a moment.
      </p>
    );
  }
  if (entries.length === 0) {
    return (
      <p className={styles.empty}>
        No windows have closed yet. Each moment joins the archive when the next window opens.
      </p>
    );
  }
  return (
    <div className={styles.archive}>
      {groupByMonth(entries).map(([month, items]) => (
        <section key={month} aria-labelledby={`month-${items[0]!.cycleDate}`}>
          <h2 id={`month-${items[0]!.cycleDate}`} className={styles.month}>
            {month}
          </h2>
          <ol className={styles.list}>
            {items.map((entry) => (
              <ArchiveItem key={entry.cycleDate} slot={entry.windowSlot} className={styles.item}>
                <time dateTime={entry.cycleDate} className={styles.date}>
                  {formatCycleDate(entry.cycleDate)}
                </time>
                <TextLink href={`/m/${entry.cycleDate}`} className={styles.preview}>
                  {entry.preview}
                </TextLink>
              </ArchiveItem>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

export function ArchiveIndexFallback() {
  return (
    <div className={styles.empty} aria-busy="true">
      <p>Looking through the older windows…</p>
      <NoScriptNotice />
    </div>
  );
}
