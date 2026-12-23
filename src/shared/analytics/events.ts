import { z } from "zod";

/**
 * Cookieless analytics events (D15, Q11). Closed vocabulary: every property is an
 * enum, a bucket or a cycle date, so no free text or identifier can be sent.
 * The transport is chosen when Q11 is decided; until then events go nowhere
 * (development logs them).
 */
const tier = z.enum(["high", "medium", "low", "static"]);
const fpsBucket = z.enum(["<20", "20-30", "30-45", "45-60", "60+"]);
const cycleDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const analyticsEvent = z.discriminatedUnion("name", [
  z.strictObject({ name: z.literal("window_opened"), cycleDate, current: z.boolean() }),
  z.strictObject({ name: z.literal("reader_completed"), cycleDate }),
  z.strictObject({ name: z.literal("response_revealed"), cycleDate }),
  z.strictObject({ name: z.literal("submission_sent") }),
  z.strictObject({ name: z.literal("response_sent") }),
  z.strictObject({ name: z.literal("report_sent"), target: z.enum(["moment", "response"]) }),
  z.strictObject({ name: z.literal("quality_tier"), tier }),
  z.strictObject({ name: z.literal("fps_bucket"), tier, bucket: fpsBucket }),
  z.strictObject({ name: z.literal("webgl_context_lost"), tier }),
]);

export type AnalyticsEvent = z.infer<typeof analyticsEvent>;

export function fpsToBucket(fps: number): z.infer<typeof fpsBucket> {
  if (fps < 20) return "<20";
  if (fps < 30) return "20-30";
  if (fps < 45) return "30-45";
  if (fps < 58) return "45-60";
  return "60+";
}
