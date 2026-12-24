import type { Discovery } from "@/world/types";

/**
 * Apartment 404, the tea living room (07 §4). Fiction written by the project:
 * Mr. Okafor sets two cups every evening since his wife died. Draft text for owner
 * review. Nodes are the room GLB's (art/scripts/kit/room404.py).
 *
 * The 307 chain (07 §5 step 5): the key tag needs the calendar's date and the radio's
 * voice (905), whose numbers decode to that date.
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_404: readonly Discovery[] = [
  {
    id: "404-cups",
    space: "404",
    node: "R404_Cups",
    kind: "look",
    label: "The two cups",
    content: f(
      "Two cups",
      "Two cups on the low table, a saucer under each. One is half drunk and long cold. The other is full to the brim and untouched, the tea gone dark.",
    ),
  },
  {
    id: "404-clock",
    space: "404",
    node: "R404_Clock",
    kind: "look",
    label: "The wall clock",
    content: f(
      "The wall clock",
      "A wooden wall clock with a loud, slow tick. It is the only sound in the room. Its winding key hangs from a nail beside it, worn bright.",
    ),
  },
  {
    id: "404-chair",
    space: "404",
    node: "R404_ChairB",
    kind: "look",
    label: "The other armchair",
    content: f(
      "The other armchair",
      "The cushion still holds the shape of someone smaller. A cardigan is folded over the arm, as if she had only gone to the kitchen for a moment.",
    ),
  },
  {
    id: "404-calendar",
    space: "404",
    node: "R404_Calendar",
    kind: "read",
    label: "The calendar",
    content: f(
      "The calendar",
      "A calendar from the corner shop, one month to a page. On every page the 17th is circled in red pen. On the March page it is circled twice, so hard that the pen went through the paper.",
    ),
  },
  {
    id: "404-photo",
    space: "404",
    node: "R404_Photo",
    kind: "inspect",
    label: "The photograph",
    content: f(
      "The photograph",
      "A wedding photograph in a silver frame: a young man in a borrowed suit, a woman laughing at something outside the picture. On the back, in faded ink: “Grace and Emeka. 17 March. The first evening.”",
    ),
  },
  {
    id: "404-teapot",
    space: "404",
    node: "R404_Teapot",
    kind: "inspect",
    label: "The teapot",
    content: f(
      "The teapot",
      "A brown teapot under a knitted cosy. Inside, two spoons of leaves, one for each cup. He still makes it the way she taught him, and it is still faintly warm.",
    ),
  },
  {
    id: "404-drawer",
    space: "404",
    node: "R404_Drawer",
    kind: "toggle",
    label: "The sideboard drawer",
    content: f(
      "The sideboard drawer",
      "The drawer slides out with a dry wooden sound. Tea towels, a tin of buttons, receipts held together with a clothes peg. Something small has slipped to the very back.",
    ),
    effects: [
      { type: "setState", node: "R404_Drawer", state: "open" },
      { type: "reveal", id: "404-keytag" },
    ],
  },
  {
    id: "404-keytag",
    space: "404",
    node: "R404_KeyTag",
    kind: "link",
    hidden: true,
    when: { type: "allFound", ids: ["404-calendar", "905-voice"] },
    label: "The key at the back of the drawer",
    content: f(
      "A key with a paper tag",
      "A small brass key on a paper tag. The tag says “307” in a careful hand, and under it, smaller: “Every 17th. Leave the light on.”",
    ),
    // 07 §5 step 6 (CP44): 307's door opens, with a light under it in the stairwell.
    effects: [
      { type: "unlock", space: "307" },
      { type: "setState", node: "Rstairwell_DoorGap307", state: "shown" },
    ],
  },
];
