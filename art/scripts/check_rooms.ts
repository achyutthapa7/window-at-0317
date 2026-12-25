/**
 * CP51 (brief §15 F): every discovery's node is in its room's optimized GLB, and every
 * `interactive_*` object in a room is used by a discovery (no orphan "things").
 *   npm run art:check:rooms
 */
import { readFileSync } from "node:fs";
import { DISCOVERIES } from "../../content/world/discoveries";

type Gltf = { nodes: { name?: string; extras?: Record<string, unknown> }[] };
const manifest = JSON.parse(readFileSync("src/scene/assets.manifest.json", "utf8")) as {
  rooms: Record<string, { model: string }>;
};

function nodes(file: string): Gltf["nodes"] {
  const glb = readFileSync(`public/assets/${file}`);
  if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file} is not a GLB`);
  const length = glb.readUInt32LE(12);
  return (JSON.parse(glb.subarray(20, 20 + length).toString("utf8")) as Gltf).nodes;
}

const errors: string[] = [];
for (const [room, { model }] of Object.entries(manifest.rooms)) {
  const list = nodes(model);
  const names = new Set(list.map((n) => n.name));
  const used = new Set(DISCOVERIES.filter((d) => d.space === room).map((d) => d.node));
  for (const node of used)
    if (!names.has(node)) errors.push(`${room}: no node ${node} in ${model}`);
  for (const n of list) {
    // A part in another material, parented to its node (older builds named it so).
    if (!n.name?.startsWith("interactive_") || /_part\d+$/.test(n.name)) continue;
    if (!used.has(n.name)) errors.push(`${room}: ${n.name} is used by no discovery`);
    if (n.extras?.room !== room) errors.push(`${room}: ${n.name} lacks extras.room = "${room}"`);
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `art:check:rooms: ${Object.keys(manifest.rooms).length} rooms, every discovery node present`,
);
