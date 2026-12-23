import "server-only";
import { and, asc, eq, gt, isNull, lte, or, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { moments, releases } from "@/server/db/schema";
import { applyMoment, audit, type Tx } from "@/server/moderation/service";
import { assignSlot } from "@/shared/slots/assign";
import { addCycleDays, cycleDateAt, isCycleDate } from "@/shared/time/cycle";

/**
 * Editorial scheduling (CP28). Only future cycles can be scheduled or replaced;
 * released cycles change only through takedown. Every change is audited in the
 * same transaction. Public reads are request-time and the only shared cache is
 * the ≤ 60 s s-maxage on the APIs, so no cache purge step is needed (D49).
 */
type Actor = { id: string };
type Clock = { at?: Date };
const nowSql = (at?: Date) => (at ? sql`${at.toISOString()}::timestamptz` : sql`now()`);

export type ScheduleResult = "ok" | "not_allowed" | "no_slot";

/** Slots that can never be assigned again, plus the recent sequence for scatter. */
async function slotHistory(tx: Tx, at?: Date) {
  const rows = await tx
    .select({
      slot: releases.windowSlot,
      cycleDate: releases.cycleDate,
      withdrawnAt: releases.withdrawnAt,
      released: sql<boolean>`${releases.releaseAt} <= ${nowSql(at)}`,
    })
    .from(releases)
    .orderBy(asc(releases.cycleDate));
  // Released slots stay taken even after a takedown (D35); active ones are taken too.
  const used = new Set(rows.filter((r) => r.released || !r.withdrawnAt).map((r) => r.slot));
  const recent = rows.filter((r) => !r.withdrawnAt).map((r) => r.slot);
  return { used, recent, count: rows.filter((r) => !r.withdrawnAt).length };
}

async function insertRelease(
  tx: Tx,
  actor: Actor,
  momentId: string,
  cycleDate: string,
  opts: { at?: Date; isReplacement?: boolean; slot?: string },
) {
  const history = await slotHistory(tx, opts.at);
  const slot =
    opts.slot ??
    assignSlot({
      cycleDate,
      recent: history.recent,
      used: history.used,
      cycleIndex: history.count,
    });
  if (!slot) return null;
  const [release] = await tx
    .insert(releases)
    .values({
      cycleDate,
      momentId,
      windowSlot: slot,
      createdBy: actor.id,
      isReplacement: opts.isReplacement ?? false,
    })
    .returning({ id: releases.id });
  await tx
    .update(moments)
    .set({ isReserve: false, reservePosition: null, updatedAt: new Date() })
    .where(eq(moments.id, momentId));
  await audit(tx, actor, {
    targetType: "release",
    targetId: release!.id,
    action: opts.isReplacement ? "schedule_replacement" : "schedule",
    note: `${cycleDate} ${slot}`,
  });
  return release!.id;
}

async function schedulable(tx: Tx, momentId: string) {
  const [m] = await tx.select().from(moments).where(eq(moments.id, momentId)).for("update");
  if (!m || m.status !== "approved") return false;
  const [active] = await tx
    .select({ id: releases.id })
    .from(releases)
    .where(and(eq(releases.momentId, momentId), isNull(releases.withdrawnAt)))
    .limit(1);
  return !active;
}

async function activeFor(tx: Tx, cycleDate: string, at?: Date) {
  const [row] = await tx
    .select({
      id: releases.id,
      slot: releases.windowSlot,
      momentId: releases.momentId,
      released: sql<boolean>`${releases.releaseAt} <= ${nowSql(at)}`,
    })
    .from(releases)
    .where(and(eq(releases.cycleDate, cycleDate), isNull(releases.withdrawnAt)))
    .for("update")
    .limit(1);
  return row ?? null;
}

const isFuture = async (tx: Tx, cycleDate: string, at?: Date) => {
  const { rows } = await tx.execute<{ future: boolean }>(
    sql`select ((${cycleDate}::date + time '03:17') at time zone 'UTC') > ${nowSql(at)} as future`,
  );
  return Boolean(rows[0]?.future);
};

export function scheduleMoment(
  database: Database,
  actor: Actor,
  momentId: string,
  cycleDate: string,
  { at }: Clock = {},
): Promise<ScheduleResult> {
  return database.transaction(async (tx) => {
    if (!isCycleDate(cycleDate) || !(await isFuture(tx, cycleDate, at))) return "not_allowed";
    if ((await activeFor(tx, cycleDate, at)) || !(await schedulable(tx, momentId)))
      return "not_allowed";
    return (await insertRelease(tx, actor, momentId, cycleDate, { at })) ? "ok" : "no_slot";
  });
}

/** Replace (or clear, with momentId null) a future cycle before it opens. The slot is kept. */
export function replaceScheduled(
  database: Database,
  actor: Actor,
  cycleDate: string,
  momentId: string | null,
  { at }: Clock = {},
): Promise<ScheduleResult> {
  return database.transaction(async (tx) => {
    if (!isCycleDate(cycleDate) || !(await isFuture(tx, cycleDate, at))) return "not_allowed";
    const current = await activeFor(tx, cycleDate, at);
    if (!current) return "not_allowed";
    if (momentId && !(await schedulable(tx, momentId))) return "not_allowed";
    await tx.update(releases).set({ withdrawnAt: new Date() }).where(eq(releases.id, current.id));
    await audit(tx, actor, {
      targetType: "release",
      targetId: current.id,
      action: momentId ? "replace" : "unschedule",
      note: cycleDate,
    });
    if (!momentId) return "ok";
    return (await insertRelease(tx, actor, momentId, cycleDate, { at, slot: current.slot }))
      ? "ok"
      : "no_slot";
  });
}

/**
 * Emergency takedown of a released moment (architecture §4.6), in one transaction:
 * remove the moment, withdraw its release, and, for the CURRENT cycle only,
 * open a replacement (an explicit moment, or the top of the reserve) in a new slot.
 */
export function takedown(
  database: Database,
  actor: Actor,
  momentId: string,
  opts: { replacement?: string | "reserve" | null; at?: Date } = {},
) {
  return database.transaction(async (tx) => {
    const [release] = await tx
      .select({
        id: releases.id,
        cycleDate: releases.cycleDate,
        released: sql<boolean>`${releases.releaseAt} <= ${nowSql(opts.at)}`,
      })
      .from(releases)
      .where(and(eq(releases.momentId, momentId), isNull(releases.withdrawnAt)))
      .for("update")
      .limit(1);
    if (!release?.released) return { ok: false as const };
    if (!(await applyMoment(tx, actor, momentId, "remove", "emergency takedown")))
      return { ok: false as const };
    await tx.update(releases).set({ withdrawnAt: new Date() }).where(eq(releases.id, release.id));
    await audit(tx, actor, {
      targetType: "release",
      targetId: release.id,
      action: "takedown",
      note: release.cycleDate,
    });

    const now = opts.at ?? (await tx.execute<{ now: Date }>(sql`select now() as now`)).rows[0]!.now;
    const isCurrent = release.cycleDate === cycleDateAt(new Date(now));
    let replacementId: string | null = null;
    if (isCurrent && opts.replacement) {
      replacementId = opts.replacement === "reserve" ? await topReserveId(tx) : opts.replacement;
      if (replacementId && (await schedulable(tx, replacementId))) {
        await insertRelease(tx, actor, replacementId, release.cycleDate, {
          at: opts.at,
          isReplacement: true,
        });
      } else {
        replacementId = null;
      }
    }
    return { ok: true as const, cycleDate: release.cycleDate, replaced: replacementId !== null };
  });
}

/** The reserve queue: approved, flagged, not scheduled; ordered by editors. */
export async function reserveQueue(database: Database | Tx) {
  return database
    .select({
      id: moments.id,
      title: moments.title,
      body: moments.body,
      source: moments.source,
      position: moments.reservePosition,
    })
    .from(moments)
    .where(and(eq(moments.isReserve, true), eq(moments.status, "approved")))
    .orderBy(sql`${moments.reservePosition} asc nulls last`, asc(moments.updatedAt));
}

export async function topReserveId(tx: Database | Tx): Promise<string | null> {
  return (await reserveQueue(tx))[0]?.id ?? null;
}

export function moveReserveToTop(database: Database, actor: Actor, momentId: string) {
  return database.transaction(async (tx) => {
    const queue = await reserveQueue(tx);
    if (!queue.some((m) => m.id === momentId)) return false;
    const min = Math.min(0, ...queue.map((m) => m.position ?? 0));
    await tx
      .update(moments)
      .set({ reservePosition: min - 1 })
      .where(eq(moments.id, momentId));
    await audit(tx, actor, { targetType: "moment", targetId: momentId, action: "reserve_to_top" });
    return true;
  });
}

/** The next `days` cycles after the current one, with gaps. */
export async function getSchedule(
  database: Database,
  { days = 30, at }: Clock & { days?: number } = {},
) {
  const now = at ?? (await database.execute<{ now: Date }>(sql`select now() as now`)).rows[0]!.now;
  const today = cycleDateAt(new Date(now));
  const last = addCycleDays(today, days);
  const rows = await database
    .select({
      cycleDate: releases.cycleDate,
      slot: releases.windowSlot,
      momentId: moments.id,
      title: moments.title,
      body: moments.body,
      source: moments.source,
      isReplacement: releases.isReplacement,
    })
    .from(releases)
    .innerJoin(moments, eq(moments.id, releases.momentId))
    .where(
      and(
        isNull(releases.withdrawnAt),
        gt(releases.cycleDate, today),
        lte(releases.cycleDate, last),
        or(eq(moments.status, "approved")),
      ),
    );
  const byDate = new Map(rows.map((r) => [r.cycleDate, r]));
  return Array.from({ length: days }, (_, i) => {
    const cycleDate = addCycleDays(today, i + 1);
    return { cycleDate, entry: byDate.get(cycleDate) ?? null };
  });
}
