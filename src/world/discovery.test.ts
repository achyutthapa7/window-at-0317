import { describe, expect, it } from "vitest";
import {
  availableIn,
  dayNumber,
  derive,
  find,
  foundSet,
  holds,
  explored,
  isAvailable,
  isLocked,
  lockedIn,
  notebook,
  visit,
  type Ctx,
} from "./discovery";
import { EMPTY } from "./progress";
import type { Discovery, Progress } from "./types";

const fiction = (title: string) => ({ title, body: `${title}.`, source: "fiction" as const });
const D = (d: Partial<Discovery> & Pick<Discovery, "id">): Discovery => ({
  space: "602",
  node: `N_${d.id}`,
  kind: "look",
  label: d.id,
  content: fiction(d.id),
  ...d,
});
const ALL: Discovery[] = [
  D({
    id: "a",
    effects: [
      { type: "reveal", id: "h" },
      { type: "setState", node: "L", state: "on" },
    ],
  }),
  D({ id: "b", when: { type: "found", id: "a" } }),
  D({ id: "h", hidden: true, effects: [{ type: "unlock", space: "307" }] }),
  D({ id: "late", when: { type: "afterRelease" } }),
  D({ id: "other", space: "404" }),
];
const PUB = { cycleDate: "2026-12-24", released: false };
const ctx = (found: string[], over: Partial<Ctx> = {}): Ctx => ({
  ...PUB,
  found: new Set(found),
  ...over,
});
const P = (...ids: string[]): Progress => ({ v: 1, found: ids.map((id, i) => ({ id, at: i })) });

describe("conditions", () => {
  it("found and allFound", () => {
    expect(holds({ type: "found", id: "a" }, ctx(["a"]))).toBe(true);
    expect(holds({ type: "found", id: "a" }, ctx([]))).toBe(false);
    expect(holds({ type: "allFound", ids: ["a", "b"] }, ctx(["a", "b"]))).toBe(true);
    expect(holds({ type: "allFound", ids: ["a", "b"] }, ctx(["a"]))).toBe(false);
  });
  it("all holds only when every part holds (CP46)", () => {
    const c = {
      type: "all",
      of: [{ type: "afterRelease" }, { type: "cycleParity", parity: "even" }],
    } as const;
    // 2026-12-24 is day 20811 since 1970-01-01: odd.
    expect(holds(c, ctx([], { released: true, cycleDate: "2026-12-25" }))).toBe(true);
    expect(holds(c, ctx([], { released: true }))).toBe(false);
    expect(holds(c, ctx([], { cycleDate: "2026-12-25" }))).toBe(false);
    expect(holds({ type: "all", of: [] }, ctx([]))).toBe(true);
  });
  it("afterRelease uses only the public released flag", () => {
    expect(holds({ type: "afterRelease" }, ctx([], { released: true }))).toBe(true);
    expect(holds({ type: "afterRelease" }, ctx([]))).toBe(false);
  });
  it("dateRange is inclusive and false without a cycle date", () => {
    const c = { type: "dateRange", from: "2026-12-24", to: "2026-12-31" } as const;
    expect(holds(c, ctx([]))).toBe(true);
    expect(holds(c, ctx([], { cycleDate: "2026-12-31" }))).toBe(true);
    expect(holds(c, ctx([], { cycleDate: "2027-01-01" }))).toBe(false);
    expect(holds(c, ctx([], { cycleDate: "2026-12-23" }))).toBe(false);
    expect(holds(c, ctx([], { cycleDate: null }))).toBe(false);
  });
  it("cycleParity alternates by day and is false without a valid date", () => {
    const even = { type: "cycleParity", parity: "even" } as const;
    const odd = { type: "cycleParity", parity: "odd" } as const;
    const n = dayNumber("2026-12-24")!;
    expect(holds(n % 2 === 0 ? even : odd, ctx([]))).toBe(true);
    expect(holds(n % 2 === 0 ? odd : even, ctx([]))).toBe(false);
    expect(holds(even, ctx([], { cycleDate: "2026-12-25" }))).toBe(!holds(even, ctx([])));
    expect(holds(even, ctx([], { cycleDate: null }))).toBe(false);
    expect(holds(odd, ctx([], { cycleDate: "not-a-date" }))).toBe(false);
  });
  it("dayNumber parses only YYYY-MM-DD", () => {
    expect(dayNumber("1970-01-02")).toBe(1);
    expect(dayNumber("2026-13-40")).toBeNull();
    expect(dayNumber("26-1-1")).toBeNull();
  });
});

describe("effects and availability", () => {
  it("derive applies reveal, setState and unlock in found order; ignores unknown ids", () => {
    const w = derive(ALL, P("gone", "a", "h"));
    expect([...w.revealed]).toEqual(["h"]);
    expect(w.states).toEqual({ L: "on" });
    expect([...w.unlocked]).toEqual(["307"]);
    expect(derive(ALL, EMPTY).unlocked.size).toBe(0);
  });
  it("hidden items need a reveal; conditions gate the rest", () => {
    const h = ALL[2]!;
    expect(isAvailable(h, ctx([]), derive(ALL, EMPTY))).toBe(false);
    expect(isAvailable(h, ctx(["a"]), derive(ALL, P("a")))).toBe(true);
    expect(availableIn("602", ALL, EMPTY, PUB).map((d) => d.id)).toEqual(["a"]);
    expect(availableIn("602", ALL, P("a"), PUB).map((d) => d.id)).toEqual(["a", "b", "h"]);
    expect(availableIn("602", ALL, EMPTY, { ...PUB, released: true }).map((d) => d.id)).toEqual([
      "a",
      "late",
    ]);
  });
});

describe("find", () => {
  it("records an available item once, with its time", () => {
    const p = find("a", 42, ALL, EMPTY, PUB);
    expect(p.found).toEqual([{ id: "a", at: 42 }]);
    expect(find("a", 99, ALL, p, PUB)).toBe(p);
  });
  it("ignores unknown, hidden or gated ids (no skipping the chain)", () => {
    expect(find("nope", 1, ALL, EMPTY, PUB)).toBe(EMPTY);
    expect(find("h", 1, ALL, EMPTY, PUB)).toBe(EMPTY);
    expect(find("b", 1, ALL, EMPTY, PUB)).toBe(EMPTY);
    expect(find("late", 1, ALL, EMPTY, PUB)).toBe(EMPTY);
  });
  it("foundSet lists the ids", () => {
    expect([...foundSet(P("a", "b"))]).toEqual(["a", "b"]);
  });
});

describe("notebook", () => {
  it("groups by space in found order, skipping removed items; empty when nothing found", () => {
    const book = notebook(ALL, P("other", "b", "gone", "a"));
    expect(book.map((g) => g.space)).toEqual(["404", "602"]);
    expect(book[1]!.items.map((d) => d.id)).toEqual(["b", "a"]);
    expect(notebook(ALL, EMPTY)).toEqual([]);
  });
});

describe("CP54: visits, locked things, open and listen", () => {
  const BOX = D({
    id: "box",
    kind: "open",
    locked: { until: { type: "found", id: "a" }, body: "It is locked." },
  });
  const VOICE = D({
    id: "voice",
    kind: "listen",
    sound: "numbers",
    when: { type: "visited", space: "905" },
  });
  const WORLD = [...ALL, BOX, VOICE];

  it("visited holds only for a space visited on this device", () => {
    expect(holds({ type: "visited", space: "905" }, ctx([]))).toBe(false);
    expect(holds({ type: "visited", space: "905" }, ctx([], { visited: new Set(["905"]) }))).toBe(
      true,
    );
  });

  it("records a first visit once, in order, and lists the rooms explored", () => {
    let p = visit("602", 1, EMPTY);
    p = visit("404", 2, p);
    expect(visit("602", 3, p)).toBe(p);
    expect(explored(p)).toEqual(["602", "404"]);
    expect(explored(EMPTY)).toEqual([]);
  });

  it("a locked thing is listed but cannot be found until its condition holds", () => {
    expect(availableIn("602", WORLD, EMPTY, PUB).map((d) => d.id)).toContain("box");
    expect(isLocked(BOX, ctx([]))).toBe(true);
    expect(lockedIn("602", WORLD, EMPTY, PUB)).toEqual(new Set(["box"]));
    expect(find("box", 1, WORLD, EMPTY, PUB)).toBe(EMPTY);
    const p = find("a", 1, WORLD, EMPTY, PUB);
    expect(isLocked(BOX, ctx(["a"]))).toBe(false);
    expect(lockedIn("602", WORLD, p, PUB).size).toBe(0);
    expect(find("box", 2, WORLD, p, PUB).found.map((f) => f.id)).toEqual(["a", "box"]);
    expect(isLocked(ALL[0]!, ctx([]))).toBe(false);
  });

  it("a thing that waits for a visit appears once the space is visited", () => {
    expect(availableIn("602", WORLD, EMPTY, PUB).map((d) => d.id)).not.toContain("voice");
    const p = visit("905", 1, EMPTY);
    expect(availableIn("602", WORLD, p, PUB).map((d) => d.id)).toContain("voice");
    const q = find("voice", 2, WORLD, p, PUB);
    expect(q.found.map((f) => f.id)).toEqual(["voice"]);
    expect(q.visited).toEqual([{ space: "905", at: 1 }]);
  });
});
