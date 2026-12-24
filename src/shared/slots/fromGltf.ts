/**
 * Slot metadata from the building GLB's locator nodes (BUILDING_SPEC §5). Pure: used by
 * art/scripts/gen_slots.ts to write building.generated.ts. Positions are deliberately
 * NOT extracted: the scene reads them from the loaded GLB at runtime (never hard-coded).
 */
export type FrameVariant = "steel" | "upvc" | "wood";
export type SlotMeta = {
  id: string;
  facade: "A" | "B" | "C";
  floor: number;
  bay: number;
  type: "standard" | "loggia";
  frame: FrameVariant;
  storyEligible: boolean;
  /** The static lived-in pattern whose window spill is baked (D55). */
  lit: boolean;
  kelvin: number;
};

type GltfNode = { name?: string; extras?: Record<string, unknown> };

const SLOT_NAME = /^WIN_F(0[1-9]|1[01])_B0[1-9]_[ABC]$/;
const FRAMES: readonly string[] = ["steel", "upvc", "wood"];

export function slotsFromGltf(json: { nodes?: GltfNode[] }): SlotMeta[] {
  const out: SlotMeta[] = [];
  for (const node of json.nodes ?? []) {
    if (!node.name?.startsWith("WIN_")) continue;
    if (!SLOT_NAME.test(node.name)) throw new Error(`bad slot node name ${node.name}`);
    const x = node.extras ?? {};
    const facade = x.facade;
    const type = x.type;
    const frame = x.frame;
    if (
      (facade !== "A" && facade !== "B" && facade !== "C") ||
      (type !== "standard" && type !== "loggia")
    ) {
      throw new Error(`${node.name}: bad facade/type extras`);
    }
    if (typeof frame !== "string" || !FRAMES.includes(frame))
      throw new Error(`${node.name}: bad frame`);
    const meta: SlotMeta = {
      id: node.name,
      facade,
      floor: Number(x.floor),
      bay: Number(x.bay),
      type,
      frame: frame as FrameVariant,
      storyEligible: x.storyEligible === true,
      lit: x.lit === true,
      kelvin: Number(x.kelvin ?? 0),
    };
    const expected = `WIN_F${String(meta.floor).padStart(2, "0")}_B${String(meta.bay).padStart(2, "0")}_${facade}`;
    if (expected !== meta.id) throw new Error(`${node.name}: extras disagree with the name`);
    out.push(meta);
  }
  const ids = new Set(out.map((s) => s.id));
  if (ids.size !== out.length) throw new Error("duplicate slot names");
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Reads the JSON chunk of a GLB (binary glTF) buffer. */
export function gltfJsonFromGlb(glb: Uint8Array): { nodes?: GltfNode[] } {
  const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
  const length = view.getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + length))) as {
    nodes?: GltfNode[];
  };
}
