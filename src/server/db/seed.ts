import type { Database } from "./client";
import { addCycleDays, cycleDateAt } from "@/shared/time/cycle";
import { moments, releases, responses } from "./schema";

/**
 * LOCAL DEVELOPMENT FIXTURES ONLY. Every row is `source: "editorial"` and its
 * title says it is a fixture, so nothing here can be mistaken for a real
 * submission (04 §9). Real launch content is written and approved separately (Q20).
 *
 * Historical fixtures use fixed dates. The current and next cycles are computed from
 * `now` with the release time module, so a fresh seed always has a current window
 * and one scheduled (unreleased) moment for testing that it never leaks.
 */
const fixtures = [
  {
    title: "Fixture: The kitchen lamp",
    body: "My grandmother kept a lamp in the kitchen window every night for the fishing boats, long after the last one had stopped going out. When I asked her why, she said someone might still be finding their way home.",
    cycleDate: "2026-12-01",
    windowSlot: "WIN_F05_B03_A",
  },
  {
    title: "Fixture: Bus stop, 6 a.m.",
    body: "A stranger at the bus stop gave me her umbrella and walked off into the rain before I could say anything. I still have it. I take it out on dry days, just in case I see her.",
    cycleDate: "2026-12-02",
    windowSlot: "WIN_F08_B07_A",
  },
  {
    title: "Fixture: The last voicemail",
    body: "I never deleted my father's last voicemail. It is eleven seconds long and mostly about the weather. Some nights I play it just to hear him say my name at the end.",
    cycleDate: "2026-12-03",
    windowSlot: "WIN_F03_B02_B",
  },
] as const;

const relative = [
  {
    offset: 0,
    title: "Fixture: Tonight's window",
    body: "The night bus driver waited for me even though I was not at the stop yet. He said he could see me running from three streets away, and that everybody deserves one person who waits.",
    windowSlot: "WIN_F06_B05_A",
  },
  {
    offset: 1,
    title: "Fixture: Tomorrow (unreleased)",
    body: "UNRELEASED FIXTURE. If you can read this before its release time, the release logic is broken.",
    windowSlot: "WIN_F09_B04_A",
  },
] as const;

/** Fixture responses for the current window: four approved (3 shown + 1 to reveal), one pending. */
async function seedResponses(tx: Pick<Database, "insert">, momentId: string) {
  const base = Date.UTC(2026, 0, 1);
  for (let i = 1; i <= 4; i += 1) {
    await tx.insert(responses).values({
      momentId,
      body: `Fixture response ${i}: I read this on the way home and thought of my own night bus.`,
      status: "approved",
      approvedAt: new Date(base + i * 60_000),
    });
  }
  await tx.insert(responses).values({
    momentId,
    body: "PENDING FIXTURE RESPONSE. If you can read this, moderation is bypassed.",
    status: "pending",
  });
}

export async function seed(database: Database, now: Date = new Date()): Promise<string> {
  const current = cycleDateAt(now);
  return database.transaction(async (tx) => {
    for (const fixture of fixtures) {
      const [moment] = await tx
        .insert(moments)
        .values({
          title: fixture.title,
          body: fixture.body,
          originalBody: fixture.body,
          source: "editorial",
          status: "approved",
        })
        .returning({ id: moments.id });
      if (!moment) throw new Error("seed: moment insert returned nothing");
      await tx.insert(releases).values({
        cycleDate: fixture.cycleDate,
        momentId: moment.id,
        windowSlot: fixture.windowSlot,
        createdBy: "seed",
      });
    }
    for (const fixture of relative) {
      const [moment] = await tx
        .insert(moments)
        .values({
          title: fixture.title,
          body: fixture.body,
          originalBody: fixture.body,
          source: "editorial",
          status: "approved",
        })
        .returning({ id: moments.id });
      if (!moment) throw new Error("seed: moment insert returned nothing");
      if (fixture.offset === 0) await seedResponses(tx, moment.id);
      await tx.insert(releases).values({
        cycleDate: addCycleDays(current, fixture.offset),
        momentId: moment.id,
        windowSlot: fixture.windowSlot,
        createdBy: "seed",
      });
    }
    // One approved reserve moment for fallback testing (CP28/CP29).
    await tx.insert(moments).values({
      title: "Fixture: Reserve",
      body: "A reserve fixture used to test the fallback path when a cycle has no scheduled moment.",
      originalBody:
        "A reserve fixture used to test the fallback path when a cycle has no scheduled moment.",
      source: "editorial",
      status: "approved",
      isReserve: true,
    });
    return `seeded ${fixtures.length} historical + current (${current}) + next cycle + 1 reserve`;
  });
}
