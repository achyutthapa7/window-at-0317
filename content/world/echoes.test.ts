import { describe, expect, it } from "vitest";
import { DISCOVERIES } from "./discoveries";
import { availableIn } from "@/world/discovery";
import { EMPTY } from "@/world/progress";
import { contentOf, echoBody, echoStates } from "./echoes";

const echoes = DISCOVERIES.filter((d) => d.echo);
const on = (cycleDate: string, released = true) => ({ cycleDate, released });
const today = (cycleDate: string, released = true) =>
  [...new Set(echoes.map((d) => d.space))]
    .flatMap((s) => availableIn(s, DISCOVERIES, EMPTY, on(cycleDate, released)))
    .filter((d) => d.echo)
    .map((d) => d.id);

describe("daily-release echoes (CP46, 07 §6)", () => {
  it("every release changes at least one connected object, and none before it", () => {
    for (let i = 0; i < 40; i += 1) {
      const date = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
      expect(today(date).length).toBeGreaterThanOrEqual(1);
      expect(today(date, false)).toEqual([]);
    }
    expect(today("2026-12-24")).toEqual(["905-echo-numbers", "rooftop-echo-line"]); // odd
    expect(today("2026-12-25")).toEqual(["203-echo-print", "rooftop-echo-line"]); // even
  });

  it("each echo's text comes from the cycle date alone, and changes from day to day", () => {
    for (const d of echoes) {
      const a = echoBody(d.id, "2026-12-24");
      const b = echoBody(d.id, "2026-12-25");
      expect(a).not.toBeNull();
      expect(a).not.toBe(b);
      expect(echoBody(d.id, "2026-12-24")).toBe(a); // deterministic
    }
    expect(echoBody("905-echo-numbers", "2026-12-24")).toMatch(/two four\. one two\./);
    expect(echoBody("rooftop-echo-line", "2026-12-24")).toMatch(/Thursday 24 December/);
    expect(echoBody("203-echo-print", "2026-03-17")).toMatch(/17 March/);
    expect(echoBody("rooftop-echo-line", null)).toBeNull();
    expect(echoBody("rooftop-echo-line", "not-a-date")).toBeNull();
    expect(echoBody("602-clock", "2026-12-24")).toBeNull();
  });

  it("never shows anything of a moment: only dates, weather and the building", () => {
    // The text functions take only the cycle date; this checks they stay that way.
    expect(echoBody.length).toBe(2);
    for (const d of echoes) {
      const body = echoBody(d.id, "2026-12-24")!;
      expect(body).not.toMatch(/moment|submitted|someone wrote|reader/i);
    }
  });

  it("an echo's shown text follows the date; other items keep theirs", () => {
    const line = echoes.find((d) => d.id === "rooftop-echo-line")!;
    expect(contentOf(line, on("2026-12-24")).body).toMatch(/Thursday/);
    expect(contentOf(line, on("2026-12-24")).title).toBe(line.content.title);
    expect(contentOf(line, { cycleDate: null, released: false })).toBe(line.content);
    const other = DISCOVERIES.find((d) => d.id === "602-clock")!;
    expect(contentOf(other, on("2026-12-24"))).toBe(other.content);
  });

  it("shows 203's new print in 3D only on the days it is there", () => {
    expect(echoStates(DISCOVERIES, EMPTY, on("2026-12-25"))).toEqual({
      interactive_new_print: "shown",
    });
    expect(echoStates(DISCOVERIES, EMPTY, on("2026-12-24"))).toEqual({});
    expect(echoStates(DISCOVERIES, EMPTY, on("2026-12-25", false))).toEqual({});
  });

  it("echoes are fiction, labelled, and never part of the clue chain", () => {
    for (const d of echoes) {
      expect(d.content.source).toBe("fiction");
      expect(d.hidden).toBeUndefined();
      expect(d.effects).toBeUndefined();
    }
  });
});
