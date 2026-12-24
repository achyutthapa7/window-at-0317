import type { Discovery } from "@/world/types";

/**
 * The stairwell (07 §4). Fiction written by the project: timer lights, peeling paint,
 * the mailbox wall, 307's mailbox overflowing. Draft text for owner review. Nodes are
 * the space's GLB (art/scripts/kit/roomstairwell.py).
 *
 * 07 §5 step 3: reading 811's letter to 307 reveals a key-shaped mark in the dust
 * below 307's mailbox (the letter's effects show the mark and reveal this link).
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_STAIRWELL: readonly Discovery[] = [
  {
    id: "stairwell-umbrellas",
    space: "stairwell",
    node: "Rstairwell_Umbrellas",
    kind: "look",
    label: "The umbrellas by the door",
    content: f(
      "The umbrellas",
      "A bucket of umbrellas by the street door, left for anyone caught in the rain. A note taped to the bucket asks only that they find their way back. Most of them have.",
    ),
  },
  {
    id: "stairwell-tallies",
    space: "stairwell",
    node: "Rstairwell_Tallies",
    kind: "look",
    label: "The marks on the wall",
    content: f(
      "The marks on the wall",
      "Pencil tallies on the wall of the third-floor landing, in neat fives. Someone sat on these stairs and counted something here, night after night: thirty marks, then nothing.",
    ),
  },
  {
    id: "stairwell-door307",
    space: "stairwell",
    node: "Rstairwell_Door307",
    kind: "look",
    label: "The door on the third floor",
    content: f(
      "The door of 307",
      "A plain door like all the others, with a brass 307 on it and no name. The mat in front of it is clean, as if someone still sweeps it. The door is locked.",
    ),
  },
  {
    id: "stairwell-notice",
    space: "stairwell",
    node: "Rstairwell_Notice",
    kind: "read",
    label: "The notice board",
    content: f(
      "The notice board",
      "Notices pinned in layers: the lift is out of order (the paper has gone yellow), a lost cat (found), bins on Thursdays. At the bottom, in the caretaker's hand: “Please do not slide anything under the door of 307. It is not occupied.”",
    ),
  },
  {
    id: "stairwell-mailboxes",
    space: "stairwell",
    node: "Rstairwell_Mailboxes",
    kind: "inspect",
    label: "The mailboxes",
    content: f(
      "The mailboxes",
      "Thirty dented mailboxes with names on paper slips, some typed, some in pencil, some crossed out and written again. The slip on 602 says only “M.” The one on 811 has no name, but its little door has been polished.",
    ),
  },
  {
    id: "stairwell-mailbox307",
    space: "stairwell",
    node: "Rstairwell_Mailbox307",
    kind: "inspect",
    label: "The mailbox with no name",
    content: f(
      "Mailbox 307",
      "The only box without a name. It is so full that its flap no longer closes: flyers, bills addressed to nobody, the menu of a place that shut years ago. More have fallen to the floor beneath it. The ledge below is grey with dust.",
    ),
  },
  {
    id: "stairwell-switch",
    space: "stairwell",
    node: "Rstairwell_Switch",
    kind: "toggle",
    label: "The light switch on the third floor",
    content: f(
      "The light switch",
      "You press the switch on the third-floor landing. The lamp above you clicks and hums on, and somewhere in the wall the timer starts its slow ticking.",
    ),
    effects: [{ type: "setState", node: "Rstairwell_Lamp3", state: "on" }],
  },
  {
    id: "stairwell-keymark",
    space: "stairwell",
    node: "Rstairwell_KeyMark",
    kind: "link",
    hidden: true,
    label: "The ledge below 307's box",
    content: f(
      "A shape in the dust",
      "Now that you look for it: on the dusty ledge below 307's mailbox there is a clean shape, as if a key lay there for years and was taken away not long ago. A key with a round head and two teeth. Whoever took it knew where it was.",
    ),
  },
];
