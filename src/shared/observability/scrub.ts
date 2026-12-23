/**
 * Error-report scrubbing (05 §4, D15). Story, response and report text must never
 * leave the server in an error report, so reports keep only structural fields:
 * route, method, error name, a sanitized message, a digest, and stack frame
 * locations. Any long free text is cut.
 */
export type ErrorReport = {
  name: string;
  message: string;
  digest?: string;
  route?: string;
  method?: string;
  routeType?: string;
  frames: string[];
};

const MAX_MESSAGE = 160;
// Quoted strings and long word runs are where user text appears in messages.
const QUOTED = /(["'`])(?:(?!\1).){8,}\1/g;
const SENTENCE = /\b(?:[\p{L}'’]+[\s,.;:!?]+){6,}[\p{L}'’]*/gu;

export function scrubMessage(message: string): string {
  return message.replace(QUOTED, "$1[text]$1").replace(SENTENCE, "[text]").slice(0, MAX_MESSAGE);
}

/** Path only: query strings can carry receipt codes or emails. Dates are kept. */
export function scrubPath(path: string): string {
  return path.split("?")[0]!.split("#")[0]!.slice(0, 120);
}

export function toErrorReport(
  error: unknown,
  ctx: { path?: string; method?: string; routeType?: string } = {},
): ErrorReport {
  const e = error instanceof Error ? error : new Error(String(error));
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String((error as { digest: unknown }).digest)
      : undefined;
  const frames = (e.stack ?? "")
    .split("\n")
    .slice(1, 8)
    // Keep only file:line:col, never absolute paths (they can contain user names).
    .map((line) =>
      line.trim().replace(/(?:\/|[A-Za-z]:\\)[^\s()]*[\\/]([^\\/\s()]+:\d+:\d+)/g, "$1"),
    )
    .map(scrubMessage);
  return {
    name: e.name,
    message: scrubMessage(e.message),
    digest,
    route: ctx.path ? scrubPath(ctx.path) : undefined,
    method: ctx.method,
    routeType: ctx.routeType,
    frames,
  };
}
