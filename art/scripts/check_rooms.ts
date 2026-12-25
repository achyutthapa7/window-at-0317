/**
 * CP51 (brief §15 F): every discovery's node is in its room's optimized GLB, and every
 * `interactive_*` object in a room is used by a discovery (no orphan "things").
 * CP59 (D89) quality gates, for a room rebuilt to the master brief's bar (one with a
 * low-tier model): at least MIN_CC0 sourced CC0 materials, each with its own colour,
 * normal and roughness/metal textures in the high model and no normal maps in the low
 * one; both models within their byte budgets.
 * CP63: the moment room's one interactive node is its page (`interactive_moment`).
 * CP61: every glimpse (content/world/glimpses.ts) has its set, high and low, holding
 * its GLIMPSE_<id> node, within GLIMPSE_BYTES; the low one without normal maps.
 *   npm run art:check:rooms
 */
import { readFileSync } from "node:fs";
import { DISCOVERIES } from "../../content/world/discoveries";
import { GLIMPSES } from "../../content/world/glimpses";

type Texture = { index: number } | undefined;
type Material = {
  name?: string;
  normalTexture?: Texture;
  pbrMetallicRoughness?: { baseColorTexture?: Texture; metallicRoughnessTexture?: Texture };
};
type Gltf = {
  nodes: { name?: string; extras?: Record<string, unknown> }[];
  materials?: Material[];
};
const manifest = JSON.parse(readFileSync("src/scene/assets.manifest.json", "utf8")) as {
  rooms: Record<string, { model: string; modelLow?: string }>;
  glimpses: { sets: Record<string, { model: string; modelLow: string }> };
};
const MIN_CC0 = 6;
const BYTES = { high: 3_500_000, low: 1_500_000 };
const GLIMPSE_BYTES = { high: 2_000_000, low: 1_000_000 };

function gltf(file: string): Gltf & { bytes: number } {
  const glb = readFileSync(`public/assets/${file}`);
  if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file} is not a GLB`);
  const length = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + length).toString("utf8")) as Gltf;
  return { ...json, bytes: glb.length };
}
const nodes = (file: string) => gltf(file).nodes;

function quality(room: string, model: string, modelLow: string) {
  const high = gltf(model);
  const low = gltf(modelLow);
  const cc0 = (high.materials ?? []).filter((m) => m.name?.startsWith("MAT_CC0_"));
  const full = cc0.filter(
    (m) =>
      m.pbrMetallicRoughness?.baseColorTexture &&
      m.pbrMetallicRoughness.metallicRoughnessTexture &&
      m.normalTexture,
  );
  if (full.length < MIN_CC0)
    errors.push(`${room}: ${full.length} CC0 materials with colour+normal+ORM (< ${MIN_CC0})`);
  if ((low.materials ?? []).some((m) => m.normalTexture))
    errors.push(`${room}: the low model has normal maps`);
  if (high.bytes > BYTES.high) errors.push(`${room}: ${model} ${high.bytes} B > ${BYTES.high}`);
  if (low.bytes > BYTES.low) errors.push(`${room}: ${modelLow} ${low.bytes} B > ${BYTES.low}`);
  return full.length;
}

const errors: string[] = [];
const rebuilt: string[] = [];
for (const [room, { model, modelLow }] of Object.entries(manifest.rooms)) {
  if (modelLow) rebuilt.push(`${room} (${quality(room, model, modelLow)} CC0 sets)`);
  const list = nodes(model);
  const names = new Set(list.map((n) => n.name));
  // CP63 (D91): the moment room has no discoveries; its one thing is the moment's page.
  const used = new Set(
    room === "moment"
      ? ["interactive_moment"]
      : DISCOVERIES.filter((d) => d.space === room).map((d) => d.node),
  );
  for (const node of used)
    if (!names.has(node)) errors.push(`${room}: no node ${node} in ${model}`);
  for (const n of list) {
    // A part in another material, parented to its node (older builds named it so).
    if (!n.name?.startsWith("interactive_") || /_part\d+$/.test(n.name)) continue;
    if (!used.has(n.name)) errors.push(`${room}: ${n.name} is used by no discovery`);
    if (n.extras?.room !== room) errors.push(`${room}: ${n.name} lacks extras.room = "${room}"`);
  }
}
for (const id of Object.keys(GLIMPSES)) {
  const set = manifest.glimpses.sets[id];
  if (!set) {
    errors.push(`glimpse ${id}: no set in the manifest`);
    continue;
  }
  for (const [tier, file] of [
    ["high", set.model],
    ["low", set.modelLow],
  ] as const) {
    const g = gltf(file);
    if (!g.nodes.some((n) => n.name === `GLIMPSE_${id}`))
      errors.push(`glimpse ${id}: no GLIMPSE_${id} in ${file}`);
    if (g.bytes > GLIMPSE_BYTES[tier])
      errors.push(`glimpse ${id}: ${file} ${g.bytes} B > ${GLIMPSE_BYTES[tier]}`);
    if (tier === "low" && (g.materials ?? []).some((m) => m.normalTexture))
      errors.push(`glimpse ${id}: the low model has normal maps`);
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `art:check:rooms: ${Object.keys(manifest.rooms).length} rooms, every discovery node present; ` +
    `quality gates passed: ${rebuilt.join(", ") || "none rebuilt yet"}; ` +
    `${Object.keys(GLIMPSES).length} glimpse sets within budget`,
);
