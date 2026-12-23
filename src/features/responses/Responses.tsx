import { readResponses } from "@/server/queries";
import { ResponseComposer } from "./ResponseComposer";
import { ResponseList } from "./ResponseList";
import styles from "./responses.module.css";

type ResponsesProps = { cycleDate: string; isCurrent: boolean };

/** Responses sit below the story and stay visually subordinate to it (CLAUDE.md). */
export async function Responses({ cycleDate, isCurrent }: ResponsesProps) {
  let page;
  try {
    page = await readResponses(cycleDate);
  } catch {
    return (
      <section className={styles.section} aria-labelledby="responses-heading">
        <h2 id="responses-heading" className={styles.heading}>
          Responses
        </h2>
        <p className={styles.empty}>Responses could not be loaded just now.</p>
      </section>
    );
  }
  if (!page) return null;
  return (
    <section className={styles.section} aria-labelledby="responses-heading">
      <h2 id="responses-heading" className={styles.heading}>
        Responses
      </h2>
      <ResponseList cycleDate={cycleDate} initial={page} />
      {isCurrent ? (
        <ResponseComposer cycleDate={cycleDate} />
      ) : (
        <p className={styles.closed}>Responses closed when the next window opened.</p>
      )}
    </section>
  );
}
