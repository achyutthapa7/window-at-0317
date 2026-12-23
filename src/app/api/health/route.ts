import { connection } from "next/server";
import { db } from "@/server/db/client";

/** Liveness + database reachability. Reveals nothing about content or schedule. */
export async function GET() {
  await connection();
  try {
    await db().pool.query("select 1");
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
