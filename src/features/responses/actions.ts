"use server";

import { consumeRateLimit } from "@/server/abuse/rateLimit";
import { verifyTurnstile } from "@/server/abuse/turnstile";
import { db } from "@/server/db/client";
import { currentRequester } from "@/server/request";
import { createResponse } from "@/server/responses/service";
import {
  invalid,
  RATE_LIMITED,
  UNAVAILABLE,
  VERIFICATION_FAILED,
  type ActionResult,
} from "@/shared/schemas/actionResult";
import { RATE_LIMITS } from "@/shared/schemas/limits";
import { responseSubmissionSchema } from "@/shared/schemas/submissions";

const CLOSED: ActionResult<never> = {
  ok: false,
  error: "not_found",
  message: "Responses to this window have closed.",
};

export async function submitResponse(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const parsed = responseSubmissionSchema.safeParse({
    cycleDate: form.get("cycleDate") ?? "",
    body: form.get("body") ?? "",
    website: form.get("website") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);
  try {
    const requester = await currentRequester();
    const token = form.get("cf-turnstile-response");
    if (!(await verifyTurnstile(typeof token === "string" ? token : null, requester.ip))) {
      return VERIFICATION_FAILED;
    }
    const database = db();
    const limit = await consumeRateLimit(
      database,
      `response:${requester.hash}`,
      RATE_LIMITS.response,
    );
    if (!limit.allowed) return RATE_LIMITED;
    const result = await createResponse(database, {
      cycleDate: parsed.data.cycleDate,
      body: parsed.data.body,
      submitterHash: requester.hash,
    });
    return result === "received" ? { ok: true, data: undefined } : CLOSED;
  } catch {
    return UNAVAILABLE;
  }
}
