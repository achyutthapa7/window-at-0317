"use server";

import { consumeRateLimit } from "@/server/abuse/rateLimit";
import { db } from "@/server/db/client";
import { createReport } from "@/server/reports/service";
import { currentRequester } from "@/server/request";
import {
  invalid,
  RATE_LIMITED,
  UNAVAILABLE,
  type ActionResult,
} from "@/shared/schemas/actionResult";
import { RATE_LIMITS } from "@/shared/schemas/limits";
import { reportSchema } from "@/shared/schemas/submissions";

/**
 * Reporting must be quick (≤ 3 interactions), so there is no Turnstile challenge:
 * the per-requester rate limit bounds abuse, and reports are private and reviewed.
 * The result is the same whether or not the target exists.
 */
export async function submitReport(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const parsed = reportSchema.safeParse({
    targetType: form.get("targetType") ?? "",
    targetId: form.get("targetId") ?? "",
    reason: form.get("reason") ?? undefined,
    note: form.get("note") ?? undefined,
    website: form.get("website") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);
  try {
    const requester = await currentRequester();
    const database = db();
    const limit = await consumeRateLimit(database, `report:${requester.hash}`, RATE_LIMITS.report);
    if (!limit.allowed) return RATE_LIMITED;
    await createReport(database, { ...parsed.data, reporterHash: requester.hash });
    return { ok: true, data: undefined };
  } catch {
    return UNAVAILABLE;
  }
}
