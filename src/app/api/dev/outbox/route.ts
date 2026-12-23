import { connection } from "next/server";
import { latestFromOutbox } from "@/server/auth/outbox";
import { isProductionDeploy } from "@/server/env";

/** Dev/e2e only: the latest magic link sent to an operator email. 404 in production. */
export async function GET(request: Request) {
  await connection();
  if (isProductionDeploy()) return new Response(null, { status: 404 });
  const email = new URL(request.url).searchParams.get("email")?.toLowerCase() ?? "";
  const url = latestFromOutbox(email);
  return url
    ? Response.json({ url }, { headers: { "Cache-Control": "no-store" } })
    : Response.json({ error: "none" }, { status: 404, headers: { "Cache-Control": "no-store" } });
}
