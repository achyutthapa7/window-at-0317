import { connection } from "next/server";
import styles from "@/features/editor/editor.module.css";
import { replaceAction, reserveTopAction, scheduleAction } from "@/features/editor/scheduleActions";
import { db } from "@/server/db/client";
import { listSchedulable } from "@/server/moderation/queues";
import { getSchedule, reserveQueue } from "@/server/release/schedule";
import { Button } from "@/ui/Button/Button";

const label = (m: { title: string | null; body: string }) => m.title ?? m.body.slice(0, 60);
const ERRORS: Record<string, string> = {
  not_allowed:
    "That change is not allowed (past cycle, taken cycle, or a moment that is not approved or already scheduled).",
  no_slot: "No window slot is left. The archive plan for older moments is needed (Q4).",
};

export default async function SchedulePage({ searchParams }: PageProps<"/editor/schedule">) {
  await connection();
  const { error } = (await searchParams) as { error?: string };
  const [days, options, reserve] = await Promise.all([
    getSchedule(db()),
    listSchedulable(db()),
    reserveQueue(db()),
  ]);
  const gaps = days.filter((d) => !d.entry).length;
  const choose = (name: string, allowEmpty: boolean) => (
    <select name={name} required={!allowEmpty} aria-label="Moment">
      {allowEmpty ? <option value="">(leave empty: holding state)</option> : null}
      {options.map((m) => (
        <option key={m.id} value={m.id}>
          {m.isReserve ? "[reserve] " : ""}
          {label(m)}
        </option>
      ))}
    </select>
  );
  return (
    <main className={styles.queue}>
      <h1>Schedule</h1>
      {error ? (
        <p role="alert" className={styles.error}>
          {ERRORS[error] ?? "That change failed."}
        </p>
      ) : null}
      <p>
        Next 30 cycles · <strong>{gaps === 0 ? "no gaps" : `${gaps} empty`}</strong>. An empty cycle
        shows the holding state: “The window stays closed tonight.” The release guard fills the next
        cycle from the reserve (CP29).
      </p>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Cycle (03:17 UTC)</th>
            <th scope="col">Moment</th>
            <th scope="col">Window</th>
            <th scope="col">Change</th>
          </tr>
        </thead>
        <tbody>
          {days.map(({ cycleDate, entry }) => (
            <tr key={cycleDate} data-gap={entry ? undefined : "true"}>
              <td>{cycleDate}</td>
              <td>
                {entry ? (
                  label(entry)
                ) : (
                  <strong className={styles.error}>Empty · holding state</strong>
                )}
              </td>
              <td>{entry?.slot ?? "–"}</td>
              <td>
                <form action={entry ? replaceAction : scheduleAction} className={styles.inline}>
                  <input type="hidden" name="cycleDate" value={cycleDate} />
                  {choose("momentId", Boolean(entry))}
                  <Button type="submit">{entry ? "Replace" : "Schedule"}</Button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <section aria-labelledby="reserve">
        <h2 id="reserve">Reserve queue</h2>
        {reserve.length === 0 ? (
          <p className={styles.error}>The reserve is empty. Add approved moments to it.</p>
        ) : null}
        <ol className={styles.queue}>
          {reserve.map((m, i) => (
            <li key={m.id} className={styles.item}>
              {label(m)}
              {i > 0 ? (
                <form action={reserveTopAction}>
                  <input type="hidden" name="id" value={m.id} />
                  <Button type="submit">Move to top</Button>
                </form>
              ) : (
                <span className={styles.muted}>Next to be used</span>
              )}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
