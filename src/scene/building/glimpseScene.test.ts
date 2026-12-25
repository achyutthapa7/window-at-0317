import { describe, expect, it } from "vitest";
import { Group, Object3D } from "three";
import { mistFor, showSet } from "./glimpseScene";

/** CP61: one glimpse set shown at the window's origin; the pencil window's mist. */
describe("glimpse sets", () => {
  it("shows only the asked set, moved to the origin", () => {
    const root = new Group();
    const cat = Object.assign(new Object3D(), { name: "GLIMPSE_cat" });
    const chess = Object.assign(new Object3D(), { name: "GLIMPSE_chess" });
    cat.position.set(6, 0, 0);
    chess.position.set(12, 0, 0);
    root.add(cat, chess);
    showSet(root, "chess");
    expect(chess.visible).toBe(true);
    expect(chess.position.toArray()).toEqual([0, 0, 0]);
    expect(cat.visible).toBe(false);
  });

  it("gives each mist panel its own translucency, and nothing else any", () => {
    const thick = mistFor("GL_pencil_GlassMist")!;
    const line = mistFor("GL_pencil_GlassMistLine")!;
    const clear = mistFor("GL_pencil_GlassMistClear")!;
    expect(thick.opacity).toBeGreaterThan(line.opacity);
    expect(line.opacity).toBeGreaterThan(clear.opacity);
    for (const m of [thick, line, clear]) expect(m.depthWrite).toBe(false);
    expect(mistFor("GL_pencil_Oak_1")).toBeUndefined();
  });
});
