import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/server/db/client";
import { listResponses } from "@/server/responses/service";
import { getArchive, getCurrentRelease, getMomentByCycleDate } from "@/server/release/service";

/**
 * Request-time reads for pages and route handlers. `connection()` tells Next.js
 * (Cache Components) these must never be prerendered or cached across requests:
 * release state depends on the moment of the request. `cache` dedupes per request.
 */
export const readCurrentRelease = cache(async () => {
  await connection();
  return getCurrentRelease(db());
});

export const readMoment = cache(async (cycleDate: string) => {
  await connection();
  return getMomentByCycleDate(db(), cycleDate);
});

export const readArchive = cache(async () => {
  await connection();
  return getArchive(db());
});

export const readResponses = cache(async (cycleDate: string) => {
  await connection();
  return listResponses(db(), cycleDate);
});
