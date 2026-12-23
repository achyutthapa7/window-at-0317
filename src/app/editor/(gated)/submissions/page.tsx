import Link from "next/link";
import { connection } from "next/server";
import styles from "@/features/editor/editor.module.css";
import { db } from "@/server/db/client";
import { listMoments, REVIEW_STATUSES } from "@/server/moderation/queues";
import type { MomentStatus } from "@/server/moderation/transitions";

const FILTERS: Record<string, MomentStatus[]> = {
  review: REVIEW_STATUSES,
  changes: ["changes_requested"],
  approved: ["approved"],
  rejected: ["rejected"],
  removed: ["removed", "withdrawn"],
};

export default async function SubmissionsPage({ searchParams }: PageProps<"/editor/submissions">) {
  await connection();
  const { status } = (await searchParams) as { status?: string };
  const key = status && status in FILTERS ? status : "review";
  const rows = await listMoments(db(), FILTERS[key]!);
  return (
    <main>
      <h1>Submissions</h1>
      <nav aria-label="Filter" className={styles.actions}>
        {Object.keys(FILTERS).map((f) => (
          <Link
            key={f}
            href={`/editor/submissions?status=${f}`}
            aria-current={f === key ? "page" : undefined}
          >
            {f}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? <p className={styles.muted}>Nothing here.</p> : null}
      <ul className={styles.queue}>
        {rows.map((m) => (
          <li key={m.id} className={styles.item}>
            <Link href={`/editor/submissions/${m.id}`}>{m.title ?? m.body.slice(0, 80)}</Link>
            <span className={styles.muted}>
              {m.status} · {m.source}
              {m.isReserve ? " · reserve" : ""} ·{" "}
              {m.submittedAt.toISOString().slice(0, 16).replace("T", " ")} UTC
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
