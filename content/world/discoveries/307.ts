import type { Discovery } from "@/world/types";

/**
 * Apartment 307, the room at the end of the clue chain (07 §5 step 6, CP44). Fiction
 * written by the project: Emeka from 404 keeps Grace's old flat for one night a month,
 * the 17th, with a lamp on a timer at 03:17 and her voice on a tape. Draft text for
 * owner review. Nodes are the room GLB's (art/scripts/kit/room307.py).
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_307: readonly Discovery[] = [
  {
    id: "307-sheets",
    space: "307",
    node: "interactive_dust_sheets",
    kind: "look",
    label: "The dust sheets",
    content: f(
      "The dust sheets",
      "White sheets over everything that was ever here: a sofa, a dresser, something tall and flat in the corner that might be a mirror. Where the edge of one has slipped, the floor underneath is a lighter colour, as if a rug lay there for a long time.",
    ),
  },
  {
    id: "307-path",
    space: "307",
    node: "interactive_clean_path",
    kind: "look",
    label: "The floor",
    content: f(
      "A path in the dust",
      "The floor is grey with dust, except for one clean track from the door to the window: the width of a single person, walking the same way again and again, for years.",
    ),
  },
  {
    id: "307-chairs",
    space: "307",
    node: "interactive_two_chairs",
    kind: "look",
    label: "The two chairs",
    content: f(
      "Two chairs",
      "Two painted kitchen chairs at the window, one either side of a small table, both turned to face out across the courtyard. Across the dark, on the sixth floor, a phone screen glows in an open window.",
    ),
  },
  {
    id: "307-timer",
    space: "307",
    node: "interactive_wall_timer",
    kind: "inspect",
    label: "The timer in the wall",
    content: f(
      "The timer",
      "A plug-in timer in the wall socket, the lamp's lead running to it along the skirting. Its small screen holds one programme only: on at 03:17, on the 17th of every month; off at first light.",
    ),
  },
  {
    id: "307-recorder",
    space: "307",
    node: "interactive_cassette_recorder",
    kind: "inspect",
    label: "The cassette recorder",
    content: f(
      "The cassette recorder",
      "A cassette recorder, and taped to its back a small home-made transmitter, its thin aerial run out through the window frame. The tape inside is labelled in a careful hand: “G. 17.03.” The label has been handled so often that it has gone soft.",
    ),
  },
  {
    id: "307-book",
    space: "307",
    node: "interactive_visitors_book",
    kind: "read",
    label: "The book on the table",
    content: f(
      "The visitors' book",
      "A visitors' book, the kind kept in guest houses. Every entry is on a 17th, every one in the same careful hand: “Light on. Two chairs. She would have liked the rain tonight.” “Light on. Nobody came. The lady on six is awake again.” The last page is blank except for one line: “For whoever comes next.”",
    ),
  },
  {
    id: "307-lamp",
    space: "307",
    node: "interactive_lamp",
    kind: "toggle",
    label: "The lamp",
    content: f(
      "The lamp",
      "You find the switch on the lamp's lead and press it. The shade warms to amber, and for a moment this is the window everyone has been watching: the one light at the back of the third floor, steady, at seventeen minutes past three.",
    ),
    effects: [
      { type: "setState", node: "interactive_lamp", state: "on" },
      { type: "reveal", id: "307-note" },
    ],
  },
  {
    id: "307-note",
    space: "307",
    node: "interactive_note",
    kind: "link",
    hidden: true,
    label: "The note under the lamp",
    content: f(
      "The note under the lamp",
      "A folded note under the lamp's base, addressed to no one. “This was Grace's room before it was ours. We sat at this window on our first evening, the 17th of March, and she said that in a building this size someone is always awake at three in the morning, and they should know they are not the only one. So I keep her light on, one night a month. If you found the key, you know who else is awake: the nurse on six, the postman, the one with the camera, the one who listens to the radio, the caretaker who sweeps the mat. Leave the light on for them. — E.”",
    ),
  },
  // CP54 (docs/08 §7): the mark that has followed you through the building.
  {
    id: "307-mark",
    space: "307",
    node: "interactive_drawn_window",
    kind: "look",
    label: "The pencil mark on the sill",
    content: f(
      "The mark on the sill",
      "Drawn on the sill in soft pencil, small enough to miss: a window of four panes, one shaded in. The same little window from the tag, the envelope and the margins. Here it has been gone over so many times the pencil shines.",
    ),
  },
];
