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
  const { v, found, visited } = data as { v?: unknown; found?: unknown; visited?: unknown };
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
  const places = parseVisited(visited);
  return places.length ? { v: 1, found: clean, visited: places } : { v: 1, found: clean };
}

/** CP54: the spaces visited; malformed entries are dropped, the first visit kept. */
function parseVisited(raw: unknown): { space: string; at: number }[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: { space: string; at: number }[] = [];
  for (const v of raw.slice(0, 50)) {
    if (typeof v !== "object" || v === null) continue;
    const { space, at } = v as { space?: unknown; at?: unknown };
    if (typeof space !== "string" || space.length > 20 || seen.has(space)) continue;
    if (typeof at !== "number" || !Number.isFinite(at)) continue;
    seen.add(space);
    out.push({ space, at });
  }
  return out;
}

export const serializeProgress = (p: Progress): string => JSON.stringify(p);
