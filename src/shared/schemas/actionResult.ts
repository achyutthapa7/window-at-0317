import type { z } from "zod";

/** Uniform result of every public server action. Never contains internal details. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: "invalid" | "rate_limited" | "verification_failed" | "unavailable" | "not_found";
      message: string;
      fieldErrors?: Record<string, string>;
    };

export function invalid(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  return {
    ok: false,
    error: "invalid",
    message: "Please check the highlighted field.",
    fieldErrors,
  };
}

export const RATE_LIMITED: ActionResult<never> = {
  ok: false,
  error: "rate_limited",
  message: "You have sent a lot recently. Please try again tomorrow.",
};

export const VERIFICATION_FAILED: ActionResult<never> = {
  ok: false,
  error: "verification_failed",
  message: "We could not verify this request. Please reload the page and try again.",
};

export const UNAVAILABLE: ActionResult<never> = {
  ok: false,
  error: "unavailable",
  message: "Something went wrong on our side. Please try again in a moment.",
};
