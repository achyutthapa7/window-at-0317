import styles from "./editor.module.css";

type AuditRow = {
  id: string;
  createdAt: Date;
  actor: string;
  targetType: string;
  targetId: string;
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  note: string | null;
};

export function AuditTable({
  rows,
  showTarget = false,
}: {
  rows: AuditRow[];
  showTarget?: boolean;
}) {
  if (rows.length === 0) return <p className={styles.muted}>No events yet.</p>;
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">When (UTC)</th>
          <th scope="col">Who</th>
          {showTarget ? <th scope="col">Target</th> : null}
          <th scope="col">Action</th>
          <th scope="col">Change</th>
          <th scope="col">Note</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>{r.createdAt.toISOString().slice(0, 19).replace("T", " ")}</td>
            <td>{r.actor}</td>
            {showTarget ? (
              <td>
                {r.targetType} {r.targetId.slice(0, 8)}
              </td>
            ) : null}
            <td>{r.action}</td>
            <td>
              {r.fromStatus || r.toStatus ? `${r.fromStatus ?? "–"} → ${r.toStatus ?? "–"}` : ""}
            </td>
            <td>{r.note}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
