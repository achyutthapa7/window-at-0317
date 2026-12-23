"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOperator } from "@/server/auth/requireOperator";
import { db } from "@/server/db/client";
import {
  decideMoment,
  decideReport,
  decideResponse,
  editMoment,
  setReserve,
  setSource,
} from "@/server/moderation/service";
import { LIMITS } from "@/shared/schemas/limits";
import { normalizeText } from "@/shared/schemas/text";

/**
 * Editor actions. Each one checks the operator FIRST (a direct POST without a
 * session is redirected to sign-in before anything runs), validates, then calls
 * the moderation service, which writes the audit row in the same transaction.
 */
const id = z.uuid();
const back = (form: FormData, fallback: string) => {
  const to = String(form.get("back") ?? "");
  return to.startsWith("/editor") ? to : fallback;
};
const done = (form: FormData, fallback: string, ok: boolean): never =>
  redirect(`${back(form, fallback)}${ok ? "" : "?error=not-allowed"}`);

const momentDecision = z.object({
  id,
  action: z.enum(["review", "approve", "reject", "hold", "request_changes", "remove"]),
  note: z.string().max(1000).transform(normalizeText).optional(),
});

export async function moderateMoment(form: FormData) {
  const operator = await requireOperator();
  const input = momentDecision.parse(Object.fromEntries(form));
  if (input.action === "request_changes" && !input.note) done(form, "/editor/submissions", false);
  done(
    form,
    "/editor/submissions",
    await decideMoment(db(), operator, input.id, input.action, input.note || undefined),
  );
}

const edit = z.object({
  id,
  title: z.string().max(LIMITS.momentTitle.max).transform(normalizeText).optional(),
  body: z.string().transform(normalizeText).pipe(z.string().min(1).max(LIMITS.momentBody.max)),
});

export async function editMomentText(form: FormData) {
  const operator = await requireOperator();
  const input = edit.parse(Object.fromEntries(form));
  done(
    form,
    "/editor/submissions",
    await editMoment(db(), operator, input.id, {
      title: input.title || undefined,
      body: input.body,
    }),
  );
}

export async function toggleReserve(form: FormData) {
  const operator = await requireOperator();
  const input = z
    .object({ id, reserve: z.enum(["true", "false"]) })
    .parse(Object.fromEntries(form));
  done(
    form,
    "/editor/submissions",
    await setReserve(db(), operator, input.id, input.reserve === "true"),
  );
}

export async function relabelMoment(form: FormData) {
  const operator = await requireOperator();
  const input = z
    .object({ id, source: z.enum(["editorial", "fiction"]) })
    .parse(Object.fromEntries(form));
  done(form, "/editor/submissions", await setSource(db(), operator, input.id, input.source));
}

export async function moderateResponse(form: FormData) {
  const operator = await requireOperator();
  const input = z
    .object({ id, action: z.enum(["approve", "reject", "remove"]) })
    .parse(Object.fromEntries(form));
  done(form, "/editor/responses", await decideResponse(db(), operator, input.id, input.action));
}

export async function moderateReport(form: FormData) {
  const operator = await requireOperator();
  const input = z
    .object({ id, action: z.enum(["action", "dismiss"]) })
    .parse(Object.fromEntries(form));
  done(form, "/editor/reports", await decideReport(db(), operator, input.id, input.action));
}
