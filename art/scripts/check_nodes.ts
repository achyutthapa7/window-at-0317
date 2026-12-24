/**
 * Verifies the exported GLB against BUILDING_SPEC §5 and the TS slot catalog (CP03).
 *   npm run art:check
 */
import { readFileSync } from "node:fs";
import { ALL_SLOT_COUNT, STORY_SLOTS } from "../../src/shared/slots/catalog";

type Node = {
  name?: string;
  children?: number[];
  extras?: Record<string, unknown>;
  rotation?: number[];
};

// `--runtime` checks the optimized file named in the manifest (prune must keep locators).
const runtime = process.argv.includes("--runtime");
const manifest = JSON.parse(readFileSync("src/scene/assets.manifest.json", "utf8")) as {
  building: string;
};
const file = runtime
  ? `public/assets/${manifest.building}`
  : (process.argv.slice(2).find((a) => a.endsWith(".glb")) ?? "art/build/building.raw.glb");
const glb = readFileSync(file);
if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file} is not a GLB`);
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8")) as { nodes: Node[] };

const errors: string[] = [];
const slots = gltf.nodes.filter((n) => n.name?.startsWith("WIN_"));
const pattern = /^WIN_F(0[1-9]|1[01])_B0[1-9]_[ABC]$/;
for (const n of slots) {
  if (!pattern.test(n.name!)) errors.push(`bad slot name ${n.name}`);
  for (const key of ["facade", "floor", "bay", "type", "frame", "storyEligible"]) {
    if (!(key in (n.extras ?? {}))) errors.push(`${n.name} missing extras.${key}`);
  }
}
if (slots.length !== ALL_SLOT_COUNT)
  errors.push(`expected ${ALL_SLOT_COUNT} slots, found ${slots.length}`);
if (new Set(slots.map((s) => s.name)).size !== slots.length) errors.push("duplicate slot names");

const eligible = new Set(slots.filter((s) => s.extras?.storyEligible === true).map((s) => s.name!));
const expected = new Set(STORY_SLOTS.map((s) => s.id));
const differ = [...expected]
  .filter((id) => !eligible.has(id))
  .concat([...eligible].filter((id) => !expected.has(id)));
if (differ.length)
  errors.push(`story eligibility differs from src/shared/slots/catalog.ts: ${differ.join(", ")}`);

for (const banned of ["BLD_GlassPlaceholder", "BLD_LitPanes_"]) {
  // Bake-only stand-ins must never ship: the instanced windows replace them (CP06).
  if (gltf.nodes.some((n) => n.name?.startsWith(banned)))
    errors.push(`bake-only node ${banned}* exported`);
}
const REQUIRED = [
  "BUILDING",
  "SLOTS",
  "KIT",
  "FRAME_steel",
  "FRAME_upvc",
  "FRAME_wood",
  "BLD_Frame",
  "BLD_Infill",
  "BLD_FrameC",
  "BLD_InfillC",
  "BLD_GhostSign",
  "BLD_StairTower",
  "BLD_Roof",
  "SPACES",
  "SPACE_STAIRWELL",
  "SPACE_ROOFTOP",
];
for (const required of REQUIRED) {
  if (!gltf.nodes.some((n) => n.name === required)) errors.push(`missing node ${required}`);
}

if (errors.length) {
  console.error(
    `check_nodes: ${errors.length} problem(s)\n${errors.map((e) => `  - ${e}`).join("\n")}`,
  );
  process.exit(1);
}
console.log(
  `check_nodes: OK ${runtime ? "[runtime] " : ""}(${slots.length} slots, ${eligible.size} story-eligible, names and extras match the spec)`,
);
