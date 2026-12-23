import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { db } from "@/server/db/client";
import { serverEnv } from "@/server/env";
import { runGuard } from "@/server/release/guard";

function authorized(request: Request): boolean {
  const secret = serverEnv().CRON_SECRET;
  if (!secret) return false; // no secret configured → the route is closed
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Hourly + 02:30 + 03:20 UTC (vercel.json). GET for Vercel Cron, POST for others. */
async function handle(request: Request) {
  await connection();
  if (!authorized(request)) return new Response(null, { status: 401 });
  try {
    const report = await runGuard(db());
    return Response.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      { error: "guard_failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export const GET = handle;
export const POST = handle;
