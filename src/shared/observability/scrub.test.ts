import { describe, expect, it } from "vitest";
import { scrubMessage, scrubPath, toErrorReport } from "./scrub";

const story = "My grandmother kept a lamp in the kitchen window every night for the fishing boats";

describe("error scrubbing", () => {
  it("removes quoted and sentence-like user text from messages", () => {
    expect(scrubMessage(`Failed to insert "${story}" into moments`)).not.toContain("grandmother");
    expect(scrubMessage(`value too long: ${story}`)).not.toContain("fishing");
    expect(scrubMessage("ECONNREFUSED 127.0.0.1:5432")).toBe("ECONNREFUSED 127.0.0.1:5432");
  });

  it("drops query strings and caps length", () => {
    expect(scrubPath("/leave/receipt?code=ABCD-EFGH")).toBe("/leave/receipt");
    expect(toErrorReport(new Error("x".repeat(500))).message.length).toBeLessThanOrEqual(160);
  });

  it("builds a report with no story text anywhere", () => {
    const report = toErrorReport(
      Object.assign(new Error(`bad body '${story}'`), { digest: "123" }),
      {
        path: "/m/2026-12-01?x=1",
        method: "GET",
      },
    );
    expect(JSON.stringify(report)).not.toMatch(/grandmother|lamp|fishing/);
    expect(report).toMatchObject({
      name: "Error",
      digest: "123",
      route: "/m/2026-12-01",
      method: "GET",
    });
  });

  it("keeps only file:line:col from stack frames", () => {
    const e = new Error("boom");
    e.stack =
      "Error: boom\n    at /Users/someone/app/.next/server/chunk.js:8:95963\n    at fn (/srv/app/x.js:1:2)";
    expect(toErrorReport(e).frames).toEqual(["at chunk.js:8:95963", "at fn (x.js:1:2)"]);
  });
});
