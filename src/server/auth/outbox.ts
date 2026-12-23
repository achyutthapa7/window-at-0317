import "server-only";

/**
 * Development and e2e mail outbox for magic links. Production email delivery is
 * not configured until Q16 is decided, so a production deploy never uses this:
 * there, magic-link sign-in is disabled (see auth.ts) and fails closed.
 */
type Mail = { email: string; url: string; at: number };
const store = globalThis as unknown as { __w0317Outbox?: Mail[] };

export function deliverToOutbox(email: string, url: string): void {
  store.__w0317Outbox ??= [];
  store.__w0317Outbox.push({ email, url, at: Date.now() });
  store.__w0317Outbox = store.__w0317Outbox.slice(-50);
  console.info(`[auth outbox] magic link for ${email}: ${url}`);
}

export function latestFromOutbox(email: string): string | null {
  const mails = (store.__w0317Outbox ?? []).filter((m) => m.email === email);
  return mails.at(-1)?.url ?? null;
}
