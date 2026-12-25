import type { Discovery } from "@/world/types";

/**
 * Apartment 203, the photograph room (07 §4). Fiction written by the project: a
 * photographer who documents the building's windows at night. Draft text for owner
 * review. Nodes are the room GLB's (art/scripts/kit/room203.py). The print in the
 * tray is chain step 1 (07 §5): a light in 307, which is "empty".
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_203: readonly Discovery[] = [
  {
    id: "203-prints",
    space: "203",
    node: "interactive_prints_on_lines",
    kind: "look",
    label: "The prints on the lines",
    content: f(
      "The prints on the lines",
      "Fourteen prints hang from wooden pegs. Every one is a window at night: a kitchen, a stairwell, a hand on a curtain. Every one is a window of this building.",
    ),
  },
  {
    id: "203-safelight",
    space: "203",
    node: "interactive_safelight",
    kind: "look",
    label: "The red light",
    content: f(
      "The red light",
      "A bulb in a red cage over the bench. In its light your own hands look like someone else's, and the white paper looks grey.",
    ),
  },
  {
    id: "203-blind",
    space: "203",
    node: "interactive_blind",
    kind: "look",
    label: "The blind",
    content: f(
      "The blind",
      "A blackout blind, pulled only halfway down, so the camera can see out while the paper stays safe. The cord is wound tight around a nail.",
    ),
  },
  {
    id: "203-trays",
    space: "203",
    node: "interactive_trays",
    kind: "look",
    label: "The three trays",
    content: f(
      "The three trays",
      "Developer, stop, fix, left to left, the way he was taught. The chemistry is fresh tonight: someone mixed it after dark, and the fix still smells sharp.",
    ),
  },
  {
    id: "203-contact",
    space: "203",
    node: "interactive_contact_sheet",
    kind: "read",
    label: "The contact sheet",
    content: f(
      "The contact sheet",
      "Sixteen small frames from one roll, all taken across the courtyard between three and half past three. One frame is circled in red grease pencil, and beside it: “again?” In the corner of the sheet, from an older roll, one daylight frame: two women on a pier, laughing, the same picture that stands framed on the sixth floor.",
    ),
  },
  {
    id: "203-negatives",
    space: "203",
    node: "interactive_negatives",
    kind: "read",
    label: "The binders of negatives",
    content: f(
      "The binders of negatives",
      "Binders on the shelf, each spine labelled with a year and a floor. Floor three has more binders than any other. Its newest one is marked only “3 — every 17th”.",
    ),
  },
  {
    id: "203-camera",
    space: "203",
    node: "interactive_camera",
    kind: "inspect",
    label: "The camera on the tripod",
    content: f(
      "The camera on the tripod",
      "An old film camera with a cable release, focused across the courtyard, on the third floor of the building's own back wall. The frame counter says the roll is nearly finished.",
    ),
  },
  {
    id: "203-enlarger",
    space: "203",
    node: "interactive_enlarger",
    kind: "toggle",
    label: "The enlarger",
    content: f(
      "The enlarger",
      "You press the switch. White light falls through the lens onto the baseboard for a slow count of ten, then you switch it off. The exposed sheet goes into the developer tray.",
    ),
    effects: [
      { type: "setState", node: "interactive_enlarger", state: "on" },
      { type: "reveal", id: "203-print307" },
    ],
  },
  // CP54 (docs/08 §5, Room 04): the album, and what it shows of the other rooms.
  {
    id: "203-album",
    space: "203",
    node: "interactive_photo_album",
    kind: "open",
    label: "The photo album",
    content: f(
      "The photo album",
      "Twenty years of the building, a page a year. Neighbours at windows, a wedding on the front steps in the rain. The newest page holds only one print, close up: a small brass key on a paper tag, lying on a tea table beside two cups.",
    ),
  },
  {
    id: "203-print307",
    space: "203",
    node: "interactive_print_in_tray",
    kind: "link",
    hidden: true,
    label: "The print in the tray",
    content: f(
      "The print in the tray",
      "The image rises out of the white paper: the back of the building at night, every window dark but one, on the third floor. On the border, in pencil: “307. 03:17. The caretaker says it is empty.”",
    ),
  },
  // CP46 (07 §6): a daily-release echo on even days; the print appears on the line.
  {
    id: "203-echo-print",
    space: "203",
    node: "interactive_new_print",
    kind: "look",
    echo: true,
    when: { type: "all", of: [{ type: "afterRelease" }, { type: "cycleParity", parity: "even" }] },
    label: "A new print on the line",
    content: f("A new print", "A print you have not seen before, still damp on the drying line."),
  },
];
