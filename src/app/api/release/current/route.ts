import { readCurrentRelease } from "@/server/queries";

/** Never let a cached response outlive the next release (architecture §4.3). */
const MAX_TTL_SECONDS = 60;

export async function GET() {
  try {
    const state = await readCurrentRelease();
    const untilNext = Math.floor(
      (Date.parse(state.nextReleaseAt) - Date.parse(state.serverNow)) / 1000,
    );
    const ttl = Math.max(0, Math.min(MAX_TTL_SECONDS, untilNext - 1));
    return Response.json(state, {
      headers: {
        // No stale-while-revalidate: a stale copy must never be served past the boundary.
        "Cache-Control": ttl > 0 ? `public, max-age=0, s-maxage=${ttl}` : "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "10" } },
    );
  }
}
