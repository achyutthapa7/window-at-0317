import type { Condition, Discovery, Progress, PublicContext } from "./types";

/** Days since 1970-01-01 for a YYYY-MM-DD date (UTC), or null if malformed. */
export function dayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.round(ms / 86_400_000);
}

export type Ctx = PublicContext & {
  found: ReadonlySet<string>;
  /** CP54: spaces visited on this device (empty when not given). */
  visited?: ReadonlySet<string>;
};

/** Evaluates a condition against progress and the public context. Pure. */
export function holds(c: Condition, ctx: Ctx): boolean {
  switch (c.type) {
    case "found":
      return ctx.found.has(c.id);
    case "allFound":
      return c.ids.every((id) => ctx.found.has(id));
    case "afterRelease":
      return ctx.released;
    case "dateRange":
      return ctx.cycleDate !== null && ctx.cycleDate >= c.from && ctx.cycleDate <= c.to;
    case "cycleParity": {
      const n = ctx.cycleDate === null ? null : dayNumber(ctx.cycleDate);
      return n !== null && (n % 2 === 0 ? "even" : "odd") === c.parity;
    }
    case "all":
      return c.of.every((x) => holds(x, ctx));
    case "visited":
      return ctx.visited?.has(c.space) ?? false;
  }
}

/** What the found discoveries' effects add up to, applied in found order. */
export type WorldState = {
  revealed: ReadonlySet<string>;
  states: Readonly<Record<string, string>>;
  unlocked: ReadonlySet<string>;
};

export function derive(all: readonly Discovery[], progress: Progress): WorldState {
  const byId = new Map(all.map((d) => [d.id, d]));
  const revealed = new Set<string>();
  const unlocked = new Set<string>();
  const states: Record<string, string> = {};
  for (const { id } of progress.found) {
    for (const e of byId.get(id)?.effects ?? []) {
      if (e.type === "reveal") revealed.add(e.id);
      else if (e.type === "setState") states[e.node] = e.state;
      else unlocked.add(e.space);
    }
  }
  return { revealed, states, unlocked };
}

export const foundSet = (p: Progress): ReadonlySet<string> => new Set(p.found.map((f) => f.id));
export const visitedSet = (p: Progress): ReadonlySet<string> =>
  new Set((p.visited ?? []).map((v) => v.space));
const ctxOf = (p: Progress, context: PublicContext): Ctx => ({
  ...context,
  found: foundSet(p),
  visited: visitedSet(p),
});

/** CP54: whether an item is still shut (its `locked.until` does not hold yet). */
export function isLocked(d: Discovery, ctx: Ctx): boolean {
  return d.locked !== undefined && !holds(d.locked.until, ctx);
}

/** CP54: the items of a space that are still shut, given progress and context. */
export function lockedIn(
  space: string,
  all: readonly Discovery[],
  progress: Progress,
  context: PublicContext,
): ReadonlySet<string> {
  const ctx = ctxOf(progress, context);
  return new Set(all.filter((d) => d.space === space && isLocked(d, ctx)).map((d) => d.id));
}

/** Whether a discovery can be noticed now (revealed if hidden, and its condition holds). */
export function isAvailable(d: Discovery, ctx: Ctx, world: WorldState): boolean {
  if (d.hidden && !world.revealed.has(d.id)) return false;
  return d.when === undefined || holds(d.when, ctx);
}

/** The space's discoveries that can be noticed now, in authored order. */
export function availableIn(
  space: string,
  all: readonly Discovery[],
  progress: Progress,
  context: PublicContext,
): Discovery[] {
  const ctx = ctxOf(progress, context);
  const world = derive(all, progress);
  return all.filter((d) => d.space === space && isAvailable(d, ctx, world));
}

/**
 * Records a discovery as found (idempotent). Unknown, unavailable or locked ids leave
 * the progress unchanged, so a stale DOM or a crafted call cannot skip the chain.
 */
export function find(
  id: string,
  at: number,
  all: readonly Discovery[],
  progress: Progress,
  context: PublicContext,
): Progress {
  const d = all.find((x) => x.id === id);
  if (!d || foundSet(progress).has(id)) return progress;
  const ctx = ctxOf(progress, context);
  if (!isAvailable(d, ctx, derive(all, progress)) || isLocked(d, ctx)) return progress;
  return { ...progress, found: [...progress.found, { id, at }] };
}

/** CP54: records the first visit to a space (idempotent). */
export function visit(space: string, at: number, progress: Progress): Progress {
  if (visitedSet(progress).has(space)) return progress;
  return { ...progress, visited: [...(progress.visited ?? []), { space, at }] };
}

/** CP54: the spaces visited, in the order first visited (the notebook's rooms). */
export const explored = (progress: Progress): string[] =>
  (progress.visited ?? []).map((v) => v.space);

/** The notebook (07 §5): found items grouped by space, each group in found order. */
export function notebook(
  all: readonly Discovery[],
  progress: Progress,
): { space: string; items: Discovery[] }[] {
  const byId = new Map(all.map((d) => [d.id, d]));
  const groups = new Map<string, Discovery[]>();
  for (const { id } of progress.found) {
    const d = byId.get(id);
    if (!d) continue; // an item removed from content since: skip it
    const list = groups.get(d.space) ?? [];
    list.push(d);
    groups.set(d.space, list);
  }
  return [...groups].map(([space, items]) => ({ space, items }));
}
