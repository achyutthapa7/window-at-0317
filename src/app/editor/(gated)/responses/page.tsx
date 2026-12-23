import { connection } from "next/server";
import { ActionForm } from "@/features/editor/ActionForm";
import styles from "@/features/editor/editor.module.css";
import { moderateResponse } from "@/features/editor/moderationActions";
import { db } from "@/server/db/client";
import { listPendingResponses } from "@/server/moderation/queues";

export default async function ResponsesQueue() {
  await connection();
  const rows = await listPendingResponses(db());
  return (
    <main>
      <h1>Responses to review</h1>
      {rows.length === 0 ? <p className={styles.muted}>Nothing waiting.</p> : null}
      <ul className={styles.queue}>
        {rows.map((r) => (
          <li key={r.id} className={styles.item}>
            <p className={styles.text}>{r.body}</p>
            <span className={styles.muted}>
              On the window of {r.cycleDate ?? "an unscheduled moment"}
            </span>
            <div className={styles.actions}>
              <ActionForm
                action={moderateResponse}
                id={r.id}
                back="/editor/responses"
                fields={{ action: "approve" }}
                label="Approve"
                primary
              />
              <ActionForm
                action={moderateResponse}
                id={r.id}
                back="/editor/responses"
                fields={{ action: "reject" }}
                label="Reject"
              />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
