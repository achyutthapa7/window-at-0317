import { describe, expect, it } from "vitest";
import { insideMoment, initial, roomSlug, transition, viewFor, wantsOpen } from "./machine";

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

describe("rooms (CP39)", () => {
  it("maps /room/<slug> to the room view and extracts the slug", () => {
    expect(viewFor("/room/602")).toBe("room");
    expect(viewFor("/room/602/")).toBe("room");
    expect(viewFor("/room")).toBe("other");
    expect(roomSlug("/room/602")).toBe("602");
    expect(roomSlug("/archive")).toBeNull();
  });
});

describe("the moment room (CP63, D91)", () => {
  it("is a room view, inside the current moment's window only", () => {
    expect(viewFor("/m/2026-12-26/inside")).toBe("room");
    expect(insideMoment("/m/2026-12-26/inside", "2026-12-26")).toBe(true);
    expect(insideMoment("/m/2026-12-26/inside/", "2026-12-26")).toBe(true);
    // an archived moment has no room; nor does any moment before a release
    expect(insideMoment("/m/2026-12-25/inside", "2026-12-26")).toBe(false);
    expect(insideMoment("/m/2026-12-26/inside", null)).toBe(false);
    expect(insideMoment("/m/2026-12-26", "2026-12-26")).toBe(false);
    // the hero window is not opened from inside its room
    expect(wantsOpen({ view: "room", scene: true }, "/m/2026-12-26/inside", "2026-12-26")).toBe(
      false,
    );
  });
});
