"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOperator } from "@/server/auth/requireOperator";
import { db } from "@/server/db/client";
import {
  moveReserveToTop,
  replaceScheduled,
  scheduleMoment,
  takedown,
} from "@/server/release/schedule";

const cycleDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const id = z.uuid();
const after = (path: string, result: string) =>
  redirect(result === "ok" ? path : `${path}?error=${result}`);

export async function scheduleAction(form: FormData) {
  const operator = await requireOperator();
  const input = z.object({ cycleDate, momentId: id }).parse(Object.fromEntries(form));
  after("/editor/schedule", await scheduleMoment(db(), operator, input.momentId, input.cycleDate));
}

export async function replaceAction(form: FormData) {
  const operator = await requireOperator();
  const input = z
    .object({ cycleDate, momentId: id.or(z.literal("")) })
    .parse(Object.fromEntries(form));
  after(
    "/editor/schedule",
    await replaceScheduled(db(), operator, input.cycleDate, input.momentId || null),
  );
}

export async function reserveTopAction(form: FormData) {
  const operator = await requireOperator();
  const input = z.object({ id }).parse(Object.fromEntries(form));
  after(
    "/editor/schedule",
    (await moveReserveToTop(db(), operator, input.id)) ? "ok" : "not_allowed",
  );
}

export async function takedownAction(form: FormData) {
  const operator = await requireOperator();
  const input = z
    .object({ id, replace: z.enum(["reserve", "none"]), confirm: z.literal("TAKE DOWN") })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect(`/editor/submissions/${String(form.get("id"))}?error=confirm`);
  const result = await takedown(db(), operator, input.data.id, {
    replacement: input.data.replace === "reserve" ? "reserve" : null,
  });
  redirect(`/editor/submissions/${input.data.id}${result.ok ? "" : "?error=not-allowed"}`);
}
