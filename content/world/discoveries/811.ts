import type { Discovery } from "@/world/types";

/**
 * Apartment 811, the study with letters (07 §4). Fiction written by the project: a
 * retired postman keeps the letters he could never deliver; one is addressed to
 * "Apartment 307". Draft text for owner review. Nodes are the room GLB's
 * (art/scripts/kit/room811.py). The 307 letter is chain step 2 (07 §5).
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_811: readonly Discovery[] = [
  {
    id: "811-case",
    space: "811",
    node: "R811_Case",
    kind: "look",
    label: "The sorting case",
    content: f(
      "The sorting case",
      "A postman's sorting case, brought home when the depot closed: rows of pigeonholes, each with a street name on a paper label. Most are empty. A few still hold letters.",
    ),
  },
  {
    id: "811-bag",
    space: "811",
    node: "R811_Bag",
    kind: "look",
    label: "The bag by the door",
    content: f(
      "The bag by the door",
      "A canvas post bag on the hook, its strap worn pale where it crossed his shoulder for thirty-one years. His cap hangs above it, as if the round starts in the morning.",
    ),
  },
  {
    id: "811-map",
    space: "811",
    node: "R811_Map",
    kind: "look",
    label: "The map on the wall",
    content: f(
      "The map on the wall",
      "A street map of the district, soft with age. Red pins mark the doors where no one ever answered. There are more pins on this building than on any other.",
    ),
  },
  {
    id: "811-ledger",
    space: "811",
    node: "R811_Ledger",
    kind: "read",
    label: "The ledger",
    content: f(
      "The ledger",
      "Columns in a neat, slanted hand: date, address, reason. “Moved away.” “No such person.” “Refused.” The last entry is from the week he retired.",
    ),
  },
  {
    id: "811-letters",
    space: "811",
    node: "R811_Letters",
    kind: "read",
    label: "The bundles of letters",
    content: f(
      "Bundles of letters",
      "Letters tied with red bands, sorted by year. Every one is stamped “Return to sender”, and every one came back again, because the sender had moved too. One envelope lies apart from the rest, by the lamp.",
    ),
    effects: [{ type: "reveal", id: "811-letter307" }],
  },
  {
    id: "811-magnifier",
    space: "811",
    node: "R811_Magnifier",
    kind: "inspect",
    label: "The magnifying glass",
    content: f(
      "The magnifying glass",
      "A heavy magnifier with a brass rim, for smudged postmarks. Under it lies a stamp from a country that no longer exists.",
    ),
  },
  {
    id: "811-lamp",
    space: "811",
    node: "R811_LampShade",
    kind: "toggle",
    label: "The desk lamp",
    content: f(
      "The banker's lamp",
      "You pull the little chain. The green shade glows, and a pool of warm light spreads across the desk: string, stamps, the bundles of letters.",
    ),
    effects: [{ type: "setState", node: "R811_LampShade", state: "on" }],
  },
  {
    id: "811-letter307",
    space: "811",
    node: "R811_Letter307",
    kind: "link",
    hidden: true,
    label: "The letter set apart",
    content: f(
      "The letter to 307",
      "A cream envelope, never opened: “Apartment 307, this building.” Postmarked 17 March. On the back, in his slanted hand: “Delivered by hand. No answer. A light under the door at 03:17, but no one came.”",
    ),
    // 07 §5 step 3 (CP43): now the stairwell's dust shows where a key lay.
    effects: [
      { type: "reveal", id: "stairwell-keymark" },
      { type: "setState", node: "Rstairwell_KeyMark", state: "shown" },
    ],
  },
];
