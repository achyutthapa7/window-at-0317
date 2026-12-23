import "server-only";
import { serverEnv } from "@/server/env";

/**
 * Operator alerts (Q17 default: webhook now; email once a provider exists, Q16).
 * Messages never contain story text or visitor data, only cycle dates and states.
 */
export async function sendAlert(messages: string[]): Promise<"sent" | "logged"> {
  if (messages.length === 0) return "logged";
  const text = `The Window at 03:17 · release guard\n${messages.map((m) => `• ${m}`).join("\n")}`;
  console.error(`[alert] ${text}`);
  const url = serverEnv().ALERT_WEBHOOK_URL;
  if (!url) return "logged";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // `text` works for Slack and Discord-compatible (`content`) webhooks alike.
      body: JSON.stringify({ text, content: text }),
      signal: AbortSignal.timeout(5_000),
    });
    return res.ok ? "sent" : "logged";
  } catch {
    return "logged";
  }
}
