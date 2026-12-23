import { connection } from "next/server";
import { db } from "@/server/db/client";
import { listResponses } from "@/server/responses/service";

/** Next approved responses for a published moment: `?offset=n&limit=1..5`. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/moments/[cycleDate]/responses">,
) {
  await connection();
  const { cycleDate } = await ctx.params;
  const url = new URL(request.url);
  const offset = Number.parseInt(url.searchParams.get("offset") ?? "0", 10);
  const limit = Number.parseInt(url.searchParams.get("limit") ?? "3", 10);
  try {
    const page = await listResponses(db(), cycleDate, {
      offset: Number.isFinite(offset) ? offset : 0,
      limit: Number.isFinite(limit) ? limit : 3,
    });
    // Unknown and unreleased dates are identical, and never cached past a release.
    if (!page) {
      return Response.json(
        { error: "not_found" },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(page, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
  } catch {
    return Response.json(
      { error: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "10" } },
    );
  }
}
