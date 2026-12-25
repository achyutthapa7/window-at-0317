import { describe, expect, it } from "vitest";
import { EMPTY, parseProgress, PROGRESS_KEY, serializeProgress } from "./progress";

describe("progress (device only)", () => {
  it("round-trips and uses the documented key", () => {
    const p = { v: 1 as const, found: [{ id: "602-notes", at: 1 }] };
    expect(parseProgress(serializeProgress(p))).toEqual(p);
    expect(PROGRESS_KEY).toBe("w0317.found");
  });
  it("treats anything malformed as empty", () => {
    for (const raw of [null, "", "{", "null", "42", '{"v":2,"found":[]}', '{"v":1,"found":{}}'])
      expect(parseProgress(raw)).toEqual(EMPTY);
  });
  it("drops bad, duplicate and oversized entries", () => {
    const raw = JSON.stringify({
      v: 1,
      found: [
        { id: "a", at: 1 },
        { id: "a", at: 2 },
        null,
        { id: 3, at: 1 },
        { id: "b", at: "x" },
        { id: "c", at: Infinity },
        { id: "x".repeat(81), at: 1 },
        { id: "d", at: 4 },
      ],
    });
    expect(parseProgress(raw).found).toEqual([
      { id: "a", at: 1 },
      { id: "d", at: 4 },
    ]);
  });
  it("caps the list length", () => {
    const found = Array.from({ length: 600 }, (_, i) => ({ id: `i${i}`, at: i }));
    expect(parseProgress(JSON.stringify({ v: 1, found })).found).toHaveLength(500);
  });

  it("keeps the spaces visited (CP54), dropping malformed or repeated entries", () => {
    const raw = JSON.stringify({
      v: 1,
      found: [],
      visited: [
        { space: "602", at: 1 },
        { space: "602", at: 2 },
        { space: 4, at: 3 },
        { space: "x".repeat(21), at: 4 },
        { space: "404", at: "late" },
        null,
        { space: "905", at: 5 },
      ],
    });
    expect(parseProgress(raw).visited).toEqual([
      { space: "602", at: 1 },
      { space: "905", at: 5 },
    ]);
    expect(
      parseProgress(JSON.stringify({ v: 1, found: [], visited: "no" })).visited,
    ).toBeUndefined();
  });
});
