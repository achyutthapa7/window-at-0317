"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeRateLimit } from "@/server/abuse/rateLimit";
import { auth, signInMethods } from "@/server/auth/auth";
import { db } from "@/server/db/client";
import { currentRequester } from "@/server/request";
import { RATE_LIMITED, UNAVAILABLE, type ActionResult } from "@/shared/schemas/actionResult";

const emailSchema = z.email();

/**
 * Always answers the same way, whether or not the address is an operator, so the
 * form cannot be used to discover who the operators are.
 */
export async function requestMagicLink(
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  if (!parsed.success) {
    return {
      ok: false,
      error: "invalid",
      message: "Please enter an email address.",
      fieldErrors: { email: "Please enter an email address." },
    };
  }
  if (!signInMethods().magicLink) return UNAVAILABLE;
  try {
    const requester = await currentRequester();
    const limit = await consumeRateLimit(db(), `signin:${requester.hash}`, {
      limit: 10,
      windowSeconds: 3_600,
    });
    if (!limit.allowed) return RATE_LIMITED;
    await auth().api.signInMagicLink({
      body: { email: parsed.data, callbackURL: "/editor" },
      headers: await headers(),
    });
    return { ok: true, data: undefined };
  } catch {
    return UNAVAILABLE;
  }
}

export async function signInWithGitHub(): Promise<void> {
  if (!signInMethods().github) redirect("/editor/sign-in?error=unavailable");
  const result = await auth().api.signInSocial({
    body: {
      provider: "github",
      callbackURL: "/editor",
      errorCallbackURL: "/editor/sign-in?error=denied",
    },
    headers: await headers(),
  });
  if (!result.url) redirect("/editor/sign-in?error=unavailable");
  redirect(result.url);
}

export async function signOut(): Promise<void> {
  try {
    await auth().api.signOut({ headers: await headers() });
  } finally {
    redirect("/editor/sign-in");
  }
}
