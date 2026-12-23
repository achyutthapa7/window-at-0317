import { connection } from "next/server";
import { AuditTable } from "@/features/editor/AuditTable";
import { db } from "@/server/db/client";
import { listAudit } from "@/server/moderation/queues";

export default async function AuditPage() {
  await connection();
  const rows = await listAudit(db(), { limit: 200 });
  return (
    <main>
      <h1>Audit log</h1>
      <p>The latest 200 events. The log is append-only.</p>
      <AuditTable rows={rows} showTarget />
    </main>
  );
}
