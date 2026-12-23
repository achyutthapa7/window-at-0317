import { describe, expect, it } from "vitest";
import { toPreview, toPublicMoment } from "./dto";

describe("toPublicMoment", () => {
  it("copies only allow-listed fields, even if the row carries internal ones", () => {
    const row = {
      cycleDate: "2027-01-15",
      releaseAt: new Date("2027-01-15T03:17:00Z"),
      windowSlot: "WIN_F07_B03_A",
      title: null,
      body: "Text",
      source: "submission" as const,
      originalBody: "SECRET original",
      submitterHash: "SECRET hash",
      contributorNote: "SECRET note",
      id: "SECRET-id",
    };
    const dto = toPublicMoment(row);
    expect(Object.keys(dto).sort()).toEqual(
      ["body", "cycleDate", "releasedAt", "source", "title", "windowSlot"].sort(),
    );
    expect(JSON.stringify(dto)).not.toContain("SECRET");
    expect(dto.releasedAt).toBe("2027-01-15T03:17:00.000Z");
  });
});

describe("toPreview", () => {
  it("prefers the title and otherwise shortens the body at a word boundary", () => {
    expect(toPreview("A title", "Body")).toBe("A title");
    expect(toPreview(null, "Short  body\nhere")).toBe("Short body here");
    const long = toPreview(null, "word ".repeat(40));
    expect(long.endsWith("…")).toBe(true);
    expect(long.length).toBeLessThanOrEqual(91);
  });
});
