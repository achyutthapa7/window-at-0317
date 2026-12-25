import { describe, expect, it } from "vitest";
import { ROOM_STAGES } from "@content/world/stage";
import manifest from "./sounds.manifest.json";
import { bedFor, LOOP_START } from "./beds";

/** CP64 (D92): every space, and the moment room, has a recorded bed. */
describe("recorded beds", () => {
  it("cover every room and the moment room, with a loop past the start", () => {
    for (const space of [...Object.keys(ROOM_STAGES), "moment"]) {
      const bed = bedFor(space);
      expect(bed, space).not.toBeNull();
      expect(bed!.url).toMatch(/\/sounds\/bed-[a-z0-9]+\.[0-9a-f]{10}\.m4a$/);
      expect(bed!.loop).toBeGreaterThan(LOOP_START * 10);
    }
    expect(bedFor(null)).toBeNull();
    expect(bedFor("no-such-room")).toBeNull();
  });

  it("are files of the asset base, never another host", () => {
    for (const e of Object.values(manifest)) expect(e.url).toMatch(/^sounds\//);
  });
});
