"use server";

import { consumeRateLimit } from "@/server/abuse/rateLimit";
import { verifyTurnstile } from "@/server/abuse/turnstile";
import { db } from "@/server/db/client";
import {
  createSubmission,
  receiptStatus,
  resubmitSubmission,
  withdrawSubmission,
  type ReceiptStatus,
} from "@/server/moments/submissions";
import { currentRequester } from "@/server/request";
import {
  invalid,
  RATE_LIMITED,
  UNAVAILABLE,
  VERIFICATION_FAILED,
  type ActionResult,
} from "@/shared/schemas/actionResult";
import { RATE_LIMITS } from "@/shared/schemas/limits";
import { momentSubmissionSchema, receiptCodeSchema } from "@/shared/schemas/submissions";

const entries = (form: FormData) =>
  Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));

export async function submitMoment(
  _previous: ActionResult<{ receipt: string }> | null,
  form: FormData,
): Promise<ActionResult<{ receipt: string }>> {
  const parsed = momentSubmissionSchema.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const requester = await currentRequester();
    const token = form.get("cf-turnstile-response");
    if (!(await verifyTurnstile(typeof token === "string" ? token : null, requester.ip))) {
      return VERIFICATION_FAILED;
    }
    const database = db();
    const limit = await consumeRateLimit(database, `moment:${requester.hash}`, RATE_LIMITS.moment);
    if (!limit.allowed) return RATE_LIMITED;
    const { receipt } = await createSubmission(database, {
      title: parsed.data.title,
      body: parsed.data.body,
      submitterHash: requester.hash,
    });
    return { ok: true, data: { receipt } };
  } catch {
    return UNAVAILABLE;
  }
}

type ReceiptView = { code: string; status: ReceiptStatus };

async function withReceipt<T>(
  form: FormData,
  run: (code: string) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const parsed = receiptCodeSchema.safeParse(form.get("code") ?? "");
  if (!parsed.success) return invalid(parsed.error);
  try {
    const requester = await currentRequester();
    const limit = await consumeRateLimit(
      db(),
      `receipt:${requester.hash}`,
      RATE_LIMITS.receiptLookup,
    );
    if (!limit.allowed) return RATE_LIMITED;
    return await run(parsed.data);
  } catch {
    return UNAVAILABLE;
  }
}

const NOT_FOUND: ActionResult<never> = {
  ok: false,
  error: "not_found",
  message: "We could not find a moment with that code.",
};

async function view(code: string): Promise<ActionResult<ReceiptView>> {
  const status = await receiptStatus(db(), code);
  return status ? { ok: true, data: { code, status } } : NOT_FOUND;
}

export async function lookupReceipt(
  _previous: ActionResult<ReceiptView> | null,
  form: FormData,
): Promise<ActionResult<ReceiptView>> {
  const intent = form.get("intent");
  return withReceipt(form, async (code) => {
    if (intent === "withdraw") {
      await withdrawSubmission(db(), code);
    } else if (intent === "resubmit") {
      const parsed = momentSubmissionSchema.safeParse({ ...entries(form), consent: "on" });
      if (!parsed.success) return invalid(parsed.error);
      await resubmitSubmission(db(), code, { title: parsed.data.title, body: parsed.data.body });
    }
    return view(code);
  });
}
