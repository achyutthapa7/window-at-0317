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
    node: "interactive_sorting_case",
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
    node: "interactive_postbag",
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
    node: "interactive_district_map",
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
    node: "interactive_ledger",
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
    node: "interactive_letter_bundles",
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
    node: "interactive_magnifier",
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
    node: "interactive_bankers_lamp",
    kind: "toggle",
    label: "The desk lamp",
    content: f(
      "The banker's lamp",
      "You pull the little chain. The green shade glows, and a pool of warm light spreads across the desk: string, stamps, the bundles of letters.",
    ),
    effects: [{ type: "setState", node: "interactive_bankers_lamp", state: "on" }],
  },
  // CP54 (docs/08 §5, Room 03): the letter he could not finish.
  {
    id: "811-typewriter",
    space: "811",
    node: "interactive_typewriter",
    kind: "read",
    label: "The typewriter",
    content: f(
      "The sheet in the typewriter",
      "A sheet still in the roller, typed and then struck through, line after line: “To the occupant of 307.” “To whoever leaves the light on.” “Dear Sir, I have a letter for this address and nobody to give it to.” The last line is not struck through: “I will bring it up myself on the 17th.”",
    ),
  },
  // CP54 (docs/08 §7): the drawer with no pull, shut until the magnifier shows its seam.
  {
    id: "811-compartment",
    space: "811",
    node: "interactive_hidden_compartment",
    kind: "open",
    label: "The drawer with no pull",
    locked: {
      until: { type: "found", id: "811-magnifier" },
      body: "The pedestal's lowest drawer has no pull, and it does not move. There may be a catch you cannot see from here.",
    },
    content: f(
      "The drawer with no pull",
      "Under the magnifier you find a hairline seam, and the drawer slides out. Inside: a postcard of the sea, written but never sent, and a slip of paper in his hand: “6.17 on the dial, seventeen past. Someone on nine listens too.”",
    ),
    effects: [{ type: "setState", node: "interactive_hidden_compartment", state: "open" }],
  },
  {
    id: "811-letter307",
    space: "811",
    node: "interactive_letter_307",
    kind: "link",
    hidden: true,
    label: "The letter set apart",
    content: f(
      "The letter to 307",
      "A cream envelope, never opened: “Apartment 307, this building.” Postmarked 17 March. On the back, in his slanted hand: “Delivered by hand. No answer. A light under the door at 03:17, but no one came.” Beside the address, someone else has drawn a small window, one pane shaded in.",
    ),
    // 07 §5 step 3 (CP43): now the stairwell's dust shows where a key lay.
    effects: [
      { type: "reveal", id: "stairwell-keymark" },
      { type: "setState", node: "Rstairwell_KeyMark", state: "shown" },
    ],
  },
  {
    id: "811-wall-clock",
    space: "811",
    node: "interactive_depot_clock",
    kind: "inspect",
    label: "The clock over the case",
    content: f(
      "The clock over the case",
      "A depot clock, the plain round kind that hung over every sorting frame. It stopped years ago and he never wound it again. A label on its rim, in his hand: “Last collection 03:17.”",
    ),
  },
];
