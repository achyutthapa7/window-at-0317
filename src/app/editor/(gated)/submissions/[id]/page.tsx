import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { ActionForm } from "@/features/editor/ActionForm";
import { AuditTable } from "@/features/editor/AuditTable";
import styles from "@/features/editor/editor.module.css";
import {
  editMomentText,
  moderateMoment,
  relabelMoment,
  toggleReserve,
} from "@/features/editor/moderationActions";
import { db } from "@/server/db/client";
import { getMomentForReview } from "@/server/moderation/queues";
import { momentTransition, type MomentAction } from "@/server/moderation/transitions";
import { takedownAction } from "@/features/editor/scheduleActions";
import { Button } from "@/ui/Button/Button";

const LABELS: Record<MomentAction, string> = {
  review: "Start review",
  approve: "Approve",
  reject: "Reject",
  hold: "Hold",
  request_changes: "Request changes",
  remove: "Remove",
};

export default async function ReviewPage({
  params,
  searchParams,
}: PageProps<"/editor/submissions/[id]">) {
  await connection();
  const { id } = await params;
  const { error } = (await searchParams) as { error?: string };
  if (!z.uuid().safeParse(id).success) notFound();
  const found = await getMomentForReview(db(), id);
  if (!found) notFound();
  const { moment, release, history } = found;
  const back = `/editor/submissions/${id}`;
  const actions = (Object.keys(LABELS) as MomentAction[]).filter(
    (a) => a !== "request_changes" && momentTransition(moment.status, a),
  );

  return (
    <main className={styles.queue}>
      <h1>{moment.title ?? "Untitled moment"}</h1>
      {error ? (
        <p role="alert" className={styles.error}>
          That change is not allowed in this state.
        </p>
      ) : null}
      <p className={styles.muted}>
        Status: <strong>{moment.status}</strong> · source: {moment.source}
        {moment.isReserve ? " · reserve" : ""}
        {release
          ? ` · scheduled ${release.cycleDate} in ${release.windowSlot}${release.released ? " (released)" : ""}`
          : ""}
      </p>
      <section className={styles.item} aria-labelledby="text">
        <h2 id="text">Text</h2>
        <p className={styles.text}>{moment.body}</p>
        {moment.originalBody !== moment.body ? (
          <details>
            <summary>Original as submitted</summary>
            <p className={styles.text}>{moment.originalBody}</p>
          </details>
        ) : null}
      </section>
      <section className={styles.item} aria-labelledby="decide">
        <h2 id="decide">Decide</h2>
        <div className={styles.actions}>
          {actions.map((a) => (
            <ActionForm
              key={a}
              action={moderateMoment}
              id={id}
              back={back}
              fields={{ action: a }}
              label={LABELS[a]}
              primary={a === "approve"}
            />
          ))}
        </div>
        {momentTransition(moment.status, "request_changes") ? (
          <ActionForm
            action={moderateMoment}
            id={id}
            back={back}
            fields={{ action: "request_changes" }}
            label="Request changes"
          >
            <label className={styles.field}>
              Note to the contributor (shown with their receipt code)
              <textarea name="note" rows={2} required maxLength={1000} />
            </label>
          </ActionForm>
        ) : null}
        {moment.status === "approved" ? (
          <ActionForm
            action={toggleReserve}
            id={id}
            back={back}
            fields={{ reserve: String(!moment.isReserve) }}
            label={moment.isReserve ? "Remove from reserve" : "Add to reserve"}
          />
        ) : null}
        {moment.source !== "fiction" ? (
          <ActionForm
            action={relabelMoment}
            id={id}
            back={back}
            fields={{ source: moment.source === "editorial" ? "fiction" : "editorial" }}
            label={moment.source === "editorial" ? "Label as fiction" : "Label as editorial story"}
          />
        ) : null}
      </section>
      {release?.released && moment.status === "approved" ? (
        <section className={styles.item} aria-labelledby="takedown">
          <h2 id="takedown">Emergency takedown</h2>
          <p>
            Removes this published moment and withdraws its window at once. For today&apos;s window
            you can open the top reserve moment instead.
          </p>
          <form action={takedownAction} className={styles.queue}>
            <input type="hidden" name="id" value={id} />
            <label className={styles.field}>
              Replacement
              <select name="replace" defaultValue="reserve">
                <option value="reserve">
                  Open the top reserve moment (today&apos;s window only)
                </option>
                <option value="none">No replacement (holding state)</option>
              </select>
            </label>
            <label className={styles.field}>
              Type TAKE DOWN to confirm
              <input name="confirm" autoComplete="off" required />
            </label>
            <div>
              <Button type="submit" variant="primary">
                Take down now
              </Button>
            </div>
          </form>
        </section>
      ) : null}
      <section className={styles.item} aria-labelledby="edit">
        <h2 id="edit">Light edit</h2>
        <p className={styles.muted}>
          Spelling, punctuation, length or safety only. The original is kept.
        </p>
        <form action={editMomentText} className={styles.queue}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="back" value={back} />
          <label className={styles.field}>
            Title
            <input name="title" defaultValue={moment.title ?? ""} maxLength={80} />
          </label>
          <label className={styles.field}>
            Text
            <textarea name="body" rows={8} defaultValue={moment.body} />
          </label>
          <div>
            <Button type="submit">Save edit</Button>
          </div>
        </form>
      </section>
      <section aria-labelledby="history">
        <h2 id="history">History</h2>
        <AuditTable rows={history} />
      </section>
    </main>
  );
}
