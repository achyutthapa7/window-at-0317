import { z } from "zod";
import { LIMITS } from "./limits";
import { containsContactDetails, countLinks, normalizeText } from "./text";

/** The consent text version a submission agreed to (text lives with the form). */
export const CONSENT_VERSION = "2026-12-v1";

const publicText = (min: number, max: number, label: string) =>
  z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .min(min, `${label} needs at least ${min} characters.`)
        .max(max, `${label} can be at most ${max} characters.`)
        // Contact details first: an email address also looks like a link, and the
        // contact message is the more helpful one.
        .refine(
          (t) => !containsContactDetails(t),
          "Please remove email addresses and phone numbers.",
        )
        .refine((t) => countLinks(t) === 0, "Please remove links."),
    );

/** Hidden field that humans never fill. Any value marks the request as automated. */
const honeypot = z.string().max(0).optional().or(z.literal(""));

export const momentSubmissionSchema = z.object({
  title: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .max(
          LIMITS.momentTitle.max,
          `The title can be at most ${LIMITS.momentTitle.max} characters.`,
        ),
    )
    .optional()
    .transform((t) => (t ? t : undefined)),
  body: publicText(LIMITS.momentBody.min, LIMITS.momentBody.max, "Your moment"),
  consent: z.literal("on", { error: "Please confirm you agree before sending." }),
  website: honeypot,
});

export const responseSubmissionSchema = z.object({
  cycleDate: z.string(),
  body: publicText(LIMITS.responseBody.min, LIMITS.responseBody.max, "Your response"),
  website: honeypot,
});

/** Moments are reported by cycle date, responses by their public id (D42). */
export const reportSchema = z.object({
  targetType: z.enum(["moment", "response"]),
  targetId: z.string().min(1).max(64),
  reason: z.enum(["privacy", "harmful", "illegal", "other"], {
    error: "Please choose a reason.",
  }),
  note: z
    .string()
    .transform(normalizeText)
    .pipe(
      z
        .string()
        .max(LIMITS.reportNote.max, `The note can be at most ${LIMITS.reportNote.max} characters.`),
    )
    .optional()
    .transform((t) => (t ? t : undefined)),
  website: honeypot,
});

export const receiptCodeSchema = z
  .string()
  .transform((s) => s.toUpperCase().replace(/[^A-Z0-9]/g, ""))
  .pipe(z.string().length(16, "That code does not look right. It has 16 letters and numbers."));
