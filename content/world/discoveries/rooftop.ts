import type { Discovery } from "@/world/types";

/**
 * The rooftop (07 §4). Fiction written by the project: the caretaker's garden, a bench
 * facing the city, string lights, a telescope aimed at the low building next door.
 * Draft text for owner review. Nodes are the space's GLB
 * (art/scripts/kit/roomrooftop.py). The telescope's link points back down to 307.
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_ROOFTOP: readonly Discovery[] = [
  {
    id: "rooftop-garden",
    space: "rooftop",
    node: "Rrooftop_Plants",
    kind: "look",
    label: "The garden in the crates",
    content: f(
      "The garden",
      "Tomatoes and herbs in old fruit crates, tied to canes with strips of cloth. The soil is damp: someone watered it tonight.",
    ),
  },
  {
    id: "rooftop-bench",
    space: "rooftop",
    node: "Rrooftop_Bench",
    kind: "look",
    label: "The bench",
    content: f(
      "The bench",
      "A bench on a deck of pallets, raised just enough to see over the parapet. From here the city goes on and on, lit window by lit window. The seat is worn pale at one end only.",
    ),
  },
  {
    id: "rooftop-wire",
    space: "rooftop",
    node: "Rrooftop_Wire",
    kind: "look",
    label: "The wire on the mast",
    content: f(
      "The wire on the mast",
      "A thin copper wire climbs over the back parapet from somewhere below and is tied, carefully, to the antenna mast. Followed down, it ends at a window on the ninth floor.",
    ),
  },
  {
    id: "rooftop-notebook",
    space: "rooftop",
    node: "Rrooftop_Notebook",
    kind: "read",
    label: "The caretaker's notebook",
    content: f(
      "The caretaker's notebook",
      "Watering, rain and repairs, in short lines. “Tap on 4 fixed.” “Bulb on the third floor changed again.” And once a month, always on the seventeenth: “307: checked the door. Locked. Mat swept.”",
    ),
  },
  {
    id: "rooftop-brick",
    space: "rooftop",
    node: "Rrooftop_Brick",
    kind: "inspect",
    label: "The brick by the door",
    content: f(
      "The brick by the door",
      "A brick lies by the roof door, worn smooth on one side. It has held this door open on many nights, so that it would not lock behind whoever was up here alone.",
    ),
  },
  {
    id: "rooftop-telescope",
    space: "rooftop",
    node: "Rrooftop_Telescope",
    kind: "inspect",
    label: "The telescope",
    content: f(
      "The telescope",
      "A brass telescope on a tripod, aimed down at the low building next door. It has not been moved in a long time: its feet have left clean rings on the crate it stands on.",
    ),
    effects: [{ type: "reveal", id: "rooftop-reflection" }],
  },
  {
    id: "rooftop-lights",
    space: "rooftop",
    node: "Rrooftop_Lights",
    kind: "toggle",
    label: "The string lights",
    content: f(
      "The string lights",
      "You find the plug by the door and push it in. The bulbs come on one span at a time, warm over the bench and the crates, and the roof becomes somewhere people sit.",
    ),
    effects: [{ type: "setState", node: "Rrooftop_Lights", state: "on" }],
  },
  {
    id: "rooftop-reflection",
    space: "rooftop",
    node: "Rrooftop_Lens",
    kind: "link",
    hidden: true,
    label: "Look through the telescope",
    content: f(
      "In the glass next door",
      "You bend to the eyepiece. It is focused on one dark window of the building next door, and in that black glass this building is reflected: rows of windows, all dark at this hour, except one on the third floor, warm and steady.",
    ),
  },
  // CP46 (07 §6): a daily-release echo; its body comes from content/world/echoes.ts.
  {
    id: "rooftop-echo-line",
    space: "rooftop",
    node: "Rrooftop_Notebook",
    kind: "read",
    echo: true,
    when: { type: "afterRelease" },
    label: "Tonight's line in the notebook",
    content: f(
      "Tonight's line",
      "The newest line in the caretaker's notebook, written after the window opened tonight.",
    ),
  },
];
