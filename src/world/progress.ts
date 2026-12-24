import type { Progress } from "./types";

export const PROGRESS_KEY = "w0317.found";
export const EMPTY: Progress = { v: 1, found: [] };
const MAX = 500;

/** Parses stored progress defensively: anything malformed is treated as empty. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (typeof data !== "object" || data === null) return EMPTY;
  const { v, found } = data as { v?: unknown; found?: unknown };
  if (v !== 1 || !Array.isArray(found)) return EMPTY;
  const seen = new Set<string>();
  const clean: { id: string; at: number }[] = [];
  for (const f of found.slice(0, MAX)) {
    if (typeof f !== "object" || f === null) continue;
    const { id, at } = f as { id?: unknown; at?: unknown };
    if (typeof id !== "string" || id.length > 80 || seen.has(id)) continue;
    if (typeof at !== "number" || !Number.isFinite(at)) continue;
    seen.add(id);
    clean.push({ id, at });
  }
  return { v: 1, found: clean };
}

export const serializeProgress = (p: Progress): string => JSON.stringify(p);
