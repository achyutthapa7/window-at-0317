import type { Discovery } from "@/world/types";

/**
 * Apartment 602, the sleepless bedroom (07 §4). Fiction written by the project:
 * Mira, a night-shift nurse, cannot sleep on her days off. Draft text for owner review.
 * Nodes are the room GLB's (art/scripts/kit/room602.py).
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_602: readonly Discovery[] = [
  {
    id: "602-clock",
    space: "602",
    node: "R602_ClockFace",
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
    node: "R602_Sheet",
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
    node: "R602_Curtain",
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
    node: "R602_Notes",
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
    node: "R602_Diary",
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
    node: "R602_PhoneScreen",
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
    node: "R602_DeskLamp",
    kind: "toggle",
    label: "The desk lamp",
    content: f(
      "The desk lamp",
      "You switch on the desk lamp. Warm light falls across the diary, and the writing in its margins comes out of the dark.",
    ),
    effects: [
      { type: "setState", node: "R602_DeskLamp", state: "on" },
      { type: "reveal", id: "602-margin" },
    ],
  },
  {
    id: "602-margin",
    space: "602",
    node: "R602_DiaryPage",
    kind: "link",
    hidden: true,
    label: "The margin of the diary",
    content: f(
      "In the margin",
      "A line in pencil, pressed hard: “The light in 307 again. 03:17, as always. The caretaker says 307 has been empty for years.”",
    ),
  },
];
