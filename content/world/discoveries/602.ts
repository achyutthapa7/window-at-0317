import type { Discovery } from "@/world/types";

/**
 * Apartment 602, the sleepless bedroom (07 §4). Fiction written by the project:
 * Mira, a night-shift nurse, cannot sleep on her days off. Draft text for owner review.
 * Nodes are the room GLB's `interactive_*` objects (art/scripts/kit/room602.py, CP51).
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_602: readonly Discovery[] = [
  {
    id: "602-clock",
    space: "602",
    node: "interactive_bedside_clock",
    kind: "look",
    label: "The clock",
    content: f(
      "The clock",
      "Red digits: 03:16. You watch it for a while. It does not seem to reach the next minute while anyone is looking.",
    ),
  },
  {
    id: "602-pillows",
    space: "602",
    node: "interactive_pillows",
    kind: "look",
    label: "The pillows",
    content: f(
      "The pillows",
      "One pillow is dented. The other has been pushed to the far edge of the bed, as if she tried it once and gave up.",
    ),
  },
  {
    id: "602-curtains",
    space: "602",
    node: "interactive_curtains",
    kind: "look",
    label: "The curtains",
    content: f(
      "The curtains",
      "Drawn wide open. She never closes them. From here you can see across the courtyard to the windows of the third floor.",
    ),
  },
  {
    id: "602-notes",
    space: "602",
    node: "interactive_sticky_notes",
    kind: "read",
    label: "The notes on the wall",
    content: f(
      "Notes on the wall",
      "Fourteen yellow squares, each with a date and a number of hours: 3, 2½, 4, 1, 3. The newest one says only: “Day off. Still awake.”",
    ),
  },
  {
    id: "602-diary",
    space: "602",
    node: "interactive_sleep_diary",
    kind: "read",
    label: "The sleep diary",
    content: f(
      "The sleep diary",
      "A booklet from the clinic: bedtime, waking time, how rested from one to five. Every row says one or two. It is too dark to read the small writing in the margins.",
    ),
  },
  {
    id: "602-phone",
    space: "602",
    node: "interactive_phone",
    kind: "inspect",
    label: "The phone",
    content: f(
      "The phone",
      "The screen is still lit. Next week's rota from the hospital, the night shifts marked. Below it, a message she never sent: “Are you awake too?”",
    ),
  },
  {
    id: "602-lamp",
    space: "602",
    node: "interactive_desk_lamp",
    kind: "toggle",
    label: "The desk lamp",
    content: f(
      "The desk lamp",
      "You switch on the desk lamp. Warm light falls across the diary, and the writing in its margins comes out of the dark.",
    ),
    effects: [
      { type: "setState", node: "interactive_desk_lamp", state: "on" },
      { type: "reveal", id: "602-margin" },
    ],
  },
  {
    id: "602-margin",
    space: "602",
    node: "interactive_diary_margin",
    kind: "link",
    hidden: true,
    label: "The margin of the diary",
    content: f(
      "In the margin",
      "A line in pencil, pressed hard: “The light in 307 again. 03:17, as always. The caretaker says 307 has been empty for years.” Under it, a tiny drawing of a window, one pane shaded in.",
    ),
  },
  // CP51: the reference room's new things (docs/08 §5).
  {
    id: "602-drawer",
    space: "602",
    node: "interactive_nightstand_drawer",
    kind: "toggle",
    label: "The nightstand drawer",
    content: f(
      "The nightstand drawer",
      "It sticks, then gives. Earplugs still sealed in their packet, a sleep mask, a blister of lozenges, and a lanyard coiled on top of everything.",
    ),
    effects: [
      { type: "setState", node: "interactive_nightstand_drawer", state: "open" },
      { type: "reveal", id: "602-idcard" },
    ],
  },
  {
    id: "602-idcard",
    space: "602",
    node: "interactive_id_card",
    kind: "inspect",
    hidden: true,
    label: "The card on the lanyard",
    content: f(
      "A hospital ID card",
      "A photo taken in daylight, squinting a little. “Mira K. Night Sister, Ward 6.” On the back, in biro: “Swap Thursday?” and a phone number crossed out.",
    ),
  },
  {
    id: "602-photograph",
    space: "602",
    node: "interactive_photograph",
    kind: "look",
    label: "The photograph",
    content: f(
      "The photograph",
      "Two women on a pier in bright wind, both laughing at something outside the frame. It is the only daylight in the room. On the back, in pencil: “With G., the summer before Ward 6.”",
    ),
  },
  {
    id: "602-plant",
    space: "602",
    node: "interactive_plant",
    kind: "look",
    label: "The plant on the sill",
    content: f(
      "The plant on the sill",
      "A small plant in a clay pot, leaning hard toward the glass. It has grown toward the only light it ever gets: the street, the other windows, the one across the courtyard on the third floor.",
    ),
  },
  // CP54 (docs/08 §7): a thing that changes once you have been in another room.
  {
    id: "602-lit-window",
    space: "602",
    node: "interactive_curtains",
    kind: "look",
    when: { type: "visited", space: "307" },
    label: "The window across the dark",
    content: f(
      "The window across the dark",
      "Down on the third floor, across the dark, the window you sat in is lit: the only warm light at the back of the building. From here it looks like someone is waiting up.",
    ),
  },
  {
    id: "602-print",
    space: "602",
    node: "interactive_print",
    kind: "inspect",
    label: "The print over the bed",
    content: f(
      "The print over the bed",
      "A plain blue print in a white frame, the kind that comes with the frame. She never put anything in it. On the back of the frame, in pencil: “Ward 6 Christmas, swap: from G.”",
    ),
  },
];
