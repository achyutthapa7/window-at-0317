import { describe, expect, it } from "vitest";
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

  it("every item belongs to a known room and one of its nodes (R<id>_*)", () => {
    for (const d of DISCOVERIES) {
      expect(Object.keys(ROOM_STAGES)).toContain(d.space);
      expect(d.node.startsWith(`R${d.space}_`)).toBe(true);
    }
  });

  it("each room has 6–10 things in the 07 §4 mix", () => {
    for (const space of Object.keys(ROOM_STAGES)) {
      const items = DISCOVERIES.filter((d) => d.space === space);
      const n = (kinds: string[]) => items.filter((d) => kinds.includes(d.kind)).length;
      expect(items.length).toBeGreaterThanOrEqual(6);
      expect(items.length).toBeLessThanOrEqual(10);
      expect(n(["look"])).toBeGreaterThanOrEqual(2);
      expect(n(["look"])).toBeLessThanOrEqual(3);
      expect(n(["inspect", "read"])).toBeGreaterThanOrEqual(3);
      expect(n(["inspect", "read"])).toBeLessThanOrEqual(5);
      expect(n(["toggle"])).toBeGreaterThanOrEqual(1);
      expect(n(["toggle"])).toBeLessThanOrEqual(2);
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

  it("conditions name real items, and toggles switch a node of their own room (CP41)", () => {
    const ids = new Set(DISCOVERIES.map((d) => d.id));
    for (const d of DISCOVERIES) {
      const c = d.when;
      const named = c?.type === "found" ? [c.id] : c?.type === "allFound" ? c.ids : [];
      for (const id of named) expect(ids.has(id)).toBe(true);
      for (const e of d.effects ?? []) {
        if (e.type === "setState") expect(e.node.startsWith(`R${d.space}_`)).toBe(true);
      }
      if (d.kind === "toggle") expect(d.effects?.some((e) => e.type === "setState")).toBe(true);
    }
  });

  it("no gamification wording (07 §5): no points, badges, scores or percentages", () => {
    const text = DISCOVERIES.map((d) => `${d.label} ${d.content.title} ${d.content.body}`).join(
      " ",
    );
    expect(text).not.toMatch(/\b(points?|badges?|score|achievement|unlocked|level up)\b|%/i);
  });
});
