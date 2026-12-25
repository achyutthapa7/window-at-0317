import { describe, expect, it } from "vitest";
import { DISCOVERIES } from "./discoveries";
import { AMBIENCE, SHOTS } from "./sound";
import { ROOM_STAGES } from "./stage";

describe("sound data (CP54)", () => {
  it("every space has a quiet bed", () => {
    for (const space of Object.keys(ROOM_STAGES)) {
      const r = AMBIENCE[space];
      expect(r).toBeDefined();
      expect(r!.level).toBeGreaterThan(0);
      expect(r!.level).toBeLessThanOrEqual(0.1);
    }
  });
  it("shots are short, audible tones", () => {
    for (const shot of Object.values(SHOTS))
      for (const [hz, at, length] of shot) {
        expect(hz).toBeGreaterThanOrEqual(40);
        expect(hz).toBeLessThanOrEqual(8000);
        expect(at).toBeGreaterThanOrEqual(0);
        expect(length).toBeGreaterThan(0);
        expect(length).toBeLessThanOrEqual(2);
      }
  });
  it("every listen item names a sound that exists and writes its words out", () => {
    for (const d of DISCOVERIES.filter((d) => d.kind === "listen" || d.sound)) {
      expect(d.sound && SHOTS[d.sound]).toBeTruthy();
      expect(d.content.body.length).toBeGreaterThan(20);
    }
  });
});
