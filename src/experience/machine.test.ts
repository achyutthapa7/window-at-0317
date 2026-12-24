import { describe, expect, it } from "vitest";
import { initial, transition, viewFor, wantsOpen } from "./machine";

describe("experience machine", () => {
  it("maps routes to views", () => {
    expect(viewFor("/")).toBe("building");
    expect(viewFor("/m/2026-12-24")).toBe("reading");
    expect(viewFor("/m/nope")).toBe("other");
    expect(viewFor("/archive")).toBe("archive");
    expect(viewFor("/leave/receipt")).toBe("leave");
    expect(viewFor("/about")).toBe("about");
    expect(viewFor("/editor")).toBe("other");
  });

  it("route events change the view; same view is a no-op", () => {
    const s = initial("/");
    expect(transition(s, { type: "route", view: "building" })).toBe(s);
    expect(transition(s, { type: "route", view: "reading" }).view).toBe("reading");
  });

  it("scene loss is one-way and idempotent", () => {
    const lost = transition(initial("/"), { type: "sceneLost" });
    expect(lost.scene).toBe(false);
    expect(transition(lost, { type: "sceneLost" })).toBe(lost);
  });

  it("opens the hero window only for the current moment", () => {
    const r = initial("/m/2026-12-24");
    expect(wantsOpen(r, "/m/2026-12-24", "2026-12-24")).toBe(true);
    expect(wantsOpen(r, "/m/2026-12-20", "2026-12-24")).toBe(false);
    expect(wantsOpen(r, "/m/2026-12-24", null)).toBe(false);
    expect(wantsOpen(initial("/"), "/", "2026-12-24")).toBe(false);
  });
});
