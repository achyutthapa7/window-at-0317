import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/server/db/client";
import {
  listMoments,
  listOpenReports,
  listPendingResponses,
  REVIEW_STATUSES,
} from "@/server/moderation/queues";

export default async function EditorHome() {
  await connection();
  const [moments, responses, reports] = await Promise.all([
    listMoments(db(), REVIEW_STATUSES),
    listPendingResponses(db()),
    listOpenReports(db()),
  ]);
  return (
    <main>
      <h1>Overview</h1>
      <ul>
        <li>
          <Link href="/editor/submissions">Submissions to review: {moments.length}</Link>
        </li>
        <li>
          <Link href="/editor/responses">Responses to review: {responses.length}</Link>
        </li>
        <li>
          <Link href="/editor/reports">Open reports: {reports.length}</Link>
        </li>
      </ul>
    </main>
  );
}
