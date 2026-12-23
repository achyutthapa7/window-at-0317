import Link from "next/link";
import { connection } from "next/server";
import { ActionForm } from "@/features/editor/ActionForm";
import styles from "@/features/editor/editor.module.css";
import { moderateReport } from "@/features/editor/moderationActions";
import { db } from "@/server/db/client";
import { listOpenReports } from "@/server/moderation/queues";

export default async function ReportsQueue() {
  await connection();
  const rows = await listOpenReports(db());
  return (
    <main>
      <h1>Open reports</h1>
      {rows.length === 0 ? <p className={styles.muted}>No open reports.</p> : null}
      <ul className={styles.queue}>
        {rows.map((r) => (
          <li key={r.id} className={styles.item}>
            <strong>
              {r.reason} · {r.targetType}
            </strong>
            {r.note ? <p>Reporter&apos;s note: {r.note}</p> : null}
            <p className={styles.text}>{r.targetText ?? "(target no longer exists)"}</p>
            {r.targetType === "moment" ? (
              <Link href={`/editor/submissions/${r.targetId}`}>Open the moment</Link>
            ) : null}
            <div className={styles.actions}>
              <ActionForm
                action={moderateReport}
                id={r.id}
                back="/editor/reports"
                fields={{ action: "action" }}
                label={`Remove the ${r.targetType}`}
                primary
              />
              <ActionForm
                action={moderateReport}
                id={r.id}
                back="/editor/reports"
                fields={{ action: "dismiss" }}
                label="Dismiss"
              />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
