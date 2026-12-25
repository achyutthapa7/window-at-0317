import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import {
  applyAppear,
  applyGlow,
  applyHover,
  HOVER,
  moversIn,
  ownBounds,
  stepMovers,
  WARM,
} from "./nodeStates";

const mesh = (name: string, userData: Record<string, unknown> = {}) => {
  const m = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial());
  m.name = name;
  m.userData = userData;
  return m;
};

describe("room node states (CP41)", () => {
  it("a drawer rests at its closed offset and eases open, or snaps when still", () => {
    const room = new Group();
    const drawer = mesh("R404_Drawer", { closed: [0.3, 0, 0] });
    room.add(drawer, mesh("R404_Cups"));
    const movers = moversIn(room);
    expect(movers.map((m) => m.node.name)).toEqual(["R404_Drawer"]);
    stepMovers(movers, {}, 0, true);
    expect(drawer.position.x).toBeCloseTo(0.3);
    stepMovers(movers, { R404_Drawer: "open" }, 0.1, false);
    expect(drawer.position.x).toBeGreaterThan(0);
    expect(drawer.position.x).toBeLessThan(0.3);
    for (let i = 0; i < 60; i += 1) stepMovers(movers, { R404_Drawer: "open" }, 0.1, false);
    expect(drawer.position.x).toBe(0);
    stepMovers(movers, {}, 0.1, true);
    expect(drawer.position.x).toBeCloseTo(0.3);
    // Re-reading the room keeps the modelled (open) pose, not the current one.
    expect(moversIn(room)[0]!.open.x).toBe(0);
  });

  it("a mark with `appears` is drawn only while its state is 'shown' (CP43)", () => {
    const room = new Group();
    const mark = mesh("Rstairwell_KeyMark", { appears: true });
    const dust = mesh("Rstairwell_Dust");
    room.add(mark, dust);
    applyAppear(room, {});
    expect([mark.visible, dust.visible]).toEqual([false, true]);
    applyAppear(room, { Rstairwell_KeyMark: "shown" });
    expect(mark.visible).toBe(true);
    applyAppear(room, { Rstairwell_KeyMark: "off", Rstairwell_Dust: "off" });
    expect([mark.visible, dust.visible]).toEqual([false, true]);
  });

  it("ignores malformed closed extras", () => {
    const room = new Group();
    room.add(mesh("A", { closed: [1, 2] }), mesh("B", { closed: "x" }));
    expect(moversIn(room)).toEqual([]);
  });

  it("'on' glows in the node's own colour, lights the room, and turns back off", () => {
    const room = new Group();
    const shade = mesh("R811_LampShade", { on_color: "#5fbf7a", on_light: 1.2 });
    const lamp = mesh("R602_DeskLamp");
    room.add(shade, lamp);
    const lit = applyGlow(room, { R811_LampShade: "on" });
    expect(lit?.node).toBe(shade);
    expect(lit?.intensity).toBe(1.2);
    const m = shade.material as MeshStandardMaterial;
    expect(m.emissive.g).toBeGreaterThan(m.emissive.r);
    expect(applyGlow(room, { R602_DeskLamp: "on" })?.intensity).toBe(0.6);
    expect((lamp.material as MeshStandardMaterial).emissive.equals(WARM)).toBe(true);
    expect(m.emissive.getHex()).toBe(0);
    expect(applyGlow(room, {})).toBeNull();
  });

  it("a node's own bounds leave out its children", () => {
    const shade = mesh("Shade");
    const base = mesh("Base");
    base.position.set(0, -5, 0);
    shade.add(base);
    expect(ownBounds(shade).min.y).toBeCloseTo(-0.5);
  });
});

describe("adoptQuantizedMeshes (CP41)", () => {
  it("names a quantized mesh after its node and copies extras except `closed`", async () => {
    const { adoptQuantizedMeshes } = await import("./roomSetup");
    const room = new Group();
    const drawer = new Group();
    drawer.name = "R404_Drawer";
    drawer.userData = { name: "R404_Drawer", closed: [0.3, 0, 0], lightmap: "room-404" };
    const quantized = mesh("R404_Drawer_1"); // the mesh's own (uniquified) name
    const tag = mesh("R404_KeyTag", { name: "R404_KeyTag", lightmap: "room-404" });
    drawer.add(quantized, tag);
    room.add(drawer);
    adoptQuantizedMeshes(room);
    adoptQuantizedMeshes(room); // idempotent
    expect(quantized.name).toBe("R404_Drawer");
    expect(quantized.userData).toEqual({ name: "R404_Drawer", lightmap: "room-404" });
    expect(tag.name).toBe("R404_KeyTag");
    expect(moversIn(room).map((m) => m.node)).toEqual([drawer]);
  });
});

describe("hover (CP51)", () => {
  it("warms the hovered node a little, and only that node", () => {
    const room = new Group();
    const a = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    a.name = "interactive_photograph";
    const b = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    b.name = "interactive_plant";
    room.add(a, b);
    applyGlow(room, {});
    applyHover(room, "interactive_photograph", {});
    expect((a.material as MeshStandardMaterial).emissiveIntensity).toBe(HOVER);
    expect((a.material as MeshStandardMaterial).emissive.equals(WARM)).toBe(true);
    expect((b.material as MeshStandardMaterial).emissiveIntensity).toBe(1);
    expect((b.material as MeshStandardMaterial).emissive.getHex()).toBe(0);
  });
  it("leaves a glowing screen and a lamp that is on as they are", () => {
    const room = new Group();
    const screen = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ emissive: 0x88aaff }));
    screen.name = "interactive_phone";
    room.add(screen);
    applyGlow(room, {});
    applyHover(room, "interactive_phone", {});
    expect((screen.material as MeshStandardMaterial).emissive.getHex()).toBe(0x88aaff);
    applyHover(room, null, {});
    applyHover(room, "interactive_phone", { interactive_phone: "on" });
    expect((screen.material as MeshStandardMaterial).emissive.getHex()).toBe(0x88aaff);
  });
});

describe("keyLight (CP59)", () => {
  it("reads the room root's key light extra", async () => {
    const { keyLight } = await import("./roomSetup");
    const root = new Group();
    root.add(new Group());
    root.userData.key_light = { at: [0, 0.55, 0.6], color: "#9fb4dc", intensity: 1.6 };
    expect(keyLight(root)).toEqual({ at: [0, 0.55, 0.6], color: "#9fb4dc", intensity: 1.6 });
  });

  it("ignores a room without one, or a malformed one", async () => {
    const { keyLight } = await import("./roomSetup");
    const root = new Group();
    expect(keyLight(root)).toBeNull();
    root.userData.key_light = { at: [0, 1], color: "#fff", intensity: 1 };
    expect(keyLight(root)).toBeNull();
  });
});
