import { describe, expect, it } from "vitest";
import { availableIn, derive, find } from "@/world/discovery";
import { EMPTY } from "@/world/progress";
import { ROOM_STAGES } from "../stage";
import { DISCOVERIES } from "./index";

describe("discovery content", () => {
  it("ids are unique; every item is fiction with a title, body and label", () => {
    const ids = DISCOVERIES.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of DISCOVERIES) {
      expect(d.content.source).toBe("fiction");
      expect(d.content.title.length).toBeGreaterThan(0);
      expect(d.content.body.length).toBeGreaterThan(20);
      expect(d.label.length).toBeGreaterThan(0);
    }
  });

  // A room's nodes: `R<id>_*` (the box kit) or `interactive_*` (the real rooms, CP51).
  const ownNode = (space: string, node: string) =>
    node.startsWith(`R${space}_`) ||
    (node.startsWith("interactive_") &&
      DISCOVERIES.some((d) => d.space === space && d.node === node));

  it("every item belongs to a known room and one of its nodes", () => {
    for (const d of DISCOVERIES) {
      expect(Object.keys(ROOM_STAGES)).toContain(d.space);
      expect(d.node.startsWith(`R${d.space}_`) || d.node.startsWith("interactive_")).toBe(true);
    }
  });

  it("an interactive node belongs to one room only (CP51)", () => {
    const rooms = new Map<string, string>();
    for (const d of DISCOVERIES.filter((d) => d.node.startsWith("interactive_"))) {
      expect(rooms.get(d.node) ?? d.space).toBe(d.space);
      rooms.set(d.node, d.space);
    }
  });

  // 07 §4 asked for 6–10; the real rooms (docs/08 §5, CP51) hold more to notice.
  it("each room has 6–14 things in the 07 §4 mix (daily echoes aside, CP46)", () => {
    for (const space of Object.keys(ROOM_STAGES)) {
      const items = DISCOVERIES.filter((d) => d.space === space && !d.echo);
      const n = (kinds: string[]) => items.filter((d) => kinds.includes(d.kind)).length;
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.length).toBeLessThanOrEqual(14);
      expect(n(["look"])).toBeGreaterThanOrEqual(2);
      expect(n(["look"])).toBeLessThanOrEqual(6);
      expect(n(["inspect", "read"])).toBeGreaterThanOrEqual(3);
      expect(n(["inspect", "read"])).toBeLessThanOrEqual(7);
      expect(n(["toggle"])).toBeGreaterThanOrEqual(1);
      expect(n(["toggle"])).toBeLessThanOrEqual(3);
      expect(n(["link"])).toBe(1);
    }
  });

  it("every hidden item is revealed by some effect, and references resolve", () => {
    const ids = new Set(DISCOVERIES.map((d) => d.id));
    const revealed = new Set(
      DISCOVERIES.flatMap((d) => d.effects ?? []).flatMap((e) =>
        e.type === "reveal" ? [e.id] : [],
      ),
    );
    for (const d of DISCOVERIES) if (d.hidden) expect(revealed.has(d.id)).toBe(true);
    for (const id of revealed) expect(ids.has(id)).toBe(true);
  });

  it("conditions name real items; toggles switch their own room's nodes (CP41, CP43)", () => {
    const ids = new Set(DISCOVERIES.map((d) => d.id));
    for (const d of DISCOVERIES) {
      const c = d.when;
      const named = c?.type === "found" ? [c.id] : c?.type === "allFound" ? c.ids : [];
      for (const id of named) expect(ids.has(id)).toBe(true);
      // A link may change another space (811's letter shows the stairwell's mark).
      const spaces = Object.keys(ROOM_STAGES);
      for (const e of d.effects ?? []) {
        if (e.type !== "setState") continue;
        expect(spaces.some((s) => ownNode(s, e.node))).toBe(true);
        if (d.kind === "toggle") expect(ownNode(d.space, e.node)).toBe(true);
      }
      if (d.kind === "toggle") expect(d.effects?.some((e) => e.type === "setState")).toBe(true);
    }
  });

  it("the 404 key tag needs the drawer, the calendar and 905's voice (07 §5 steps 4–5)", () => {
    const ctx = { cycleDate: "2026-12-24", released: true };
    const keyIn = (p: typeof EMPTY) =>
      availableIn("404", DISCOVERIES, p, ctx).some((d) => d.id === "404-keytag");
    let p = EMPTY;
    for (const id of ["404-drawer", "404-calendar"]) p = find(id, 1, DISCOVERIES, p, ctx);
    expect(keyIn(p)).toBe(false);
    for (const id of ["905-dial", "905-voice"]) p = find(id, 2, DISCOVERIES, p, ctx);
    expect(keyIn(p)).toBe(true);
  });

  it("811's letter reveals the key-shaped mark in the stairwell and shows it (07 §5 step 3)", () => {
    const ctx = { cycleDate: "2026-12-24", released: true };
    const markIn = (p: typeof EMPTY) =>
      availableIn("stairwell", DISCOVERIES, p, ctx).some((d) => d.id === "stairwell-keymark");
    let p = EMPTY;
    expect(markIn(p)).toBe(false);
    for (const id of ["811-letters", "811-letter307"]) p = find(id, 1, DISCOVERIES, p, ctx);
    expect(markIn(p)).toBe(true);
    expect(derive(DISCOVERIES, p).states["Rstairwell_KeyMark"]).toBe("shown");
  });

  it("the key tag opens 307 and lights its door; the lamp in 307 reveals the note (07 §5 step 6)", () => {
    const ctx = { cycleDate: "2026-12-24", released: true };
    let p = EMPTY;
    const chain = ["905-dial", "905-voice", "404-calendar", "404-drawer", "404-keytag"];
    for (const id of chain) p = find(id, 1, DISCOVERIES, p, ctx);
    expect(p.found.map((f) => f.id)).toEqual(chain);
    const world = derive(DISCOVERIES, p);
    expect(world.unlocked.has("307")).toBe(true);
    expect(world.states["Rstairwell_DoorGap307"]).toBe("shown");
    const noteIn = (q: typeof EMPTY) =>
      availableIn("307", DISCOVERIES, q, ctx).some((d) => d.id === "307-note");
    expect(noteIn(p)).toBe(false);
    p = find("307-lamp", 2, DISCOVERIES, p, ctx);
    expect(noteIn(p)).toBe(true);
    expect(derive(DISCOVERIES, p).states["interactive_lamp"]).toBe("on");
  });

  it("only the key tag opens a space (07 §5: no other way in)", () => {
    const openers = DISCOVERIES.filter((d) => d.effects?.some((e) => e.type === "unlock"));
    expect(openers.map((d) => d.id)).toEqual(["404-keytag"]);
  });

  it("no gamification wording (07 §5): no points, badges, scores or percentages", () => {
    const text = DISCOVERIES.map((d) => `${d.label} ${d.content.title} ${d.content.body}`).join(
      " ",
    );
    expect(text).not.toMatch(/\b(points?|badges?|score|achievement|unlocked|level up)\b|%/i);
  });
});
