import type { Discovery } from "@/world/types";

/**
 * Apartment 905, the radio room (07 §4). Fiction written by the project: an old
 * shortwave set tuned to a frequency where, at :17 past each hour, a recorded voice
 * reads numbers. Draft text for owner review. Nodes are the room GLB's
 * (art/scripts/kit/room905.py).
 *
 * The :17 broadcast is told in the text, never gated on the visitor's clock (release
 * and world state never come from the client clock). The voice's numbers decode to a
 * date, 17 March, which matches the calendar in 404 (07 §5 step 4).
 */
const f = (title: string, body: string) => ({ title, body, source: "fiction" as const });

export const DISCOVERIES_905: readonly Discovery[] = [
  {
    id: "905-wire",
    space: "905",
    node: "interactive_aerial_wire",
    kind: "look",
    label: "The wire on the ceiling",
    content: f(
      "The wire on the ceiling",
      "A bare copper wire, held up by little hooks, runs along the ceiling and out through a gap in the window frame. Someone has stuffed the gap with a sock against the draught.",
    ),
  },
  {
    id: "905-headphones",
    space: "905",
    node: "interactive_headphones",
    kind: "look",
    label: "The headphones",
    content: f(
      "The headphones",
      "Heavy headphones with cracked leather pads, the cord wound twice around the band. They are still slightly warm, as if they were taken off a moment ago.",
    ),
  },
  {
    id: "905-cards",
    space: "905",
    node: "interactive_station_cards",
    kind: "read",
    label: "The cards on the wall",
    content: f(
      "The cards on the wall",
      "Postcards from radio stations all over the world, confirming they were heard here: a lighthouse, a mountain, a city at night. One space in the middle is empty, with four pin holes and no card.",
    ),
  },
  {
    id: "905-log",
    space: "905",
    node: "interactive_logbook",
    kind: "read",
    label: "The logbook",
    content: f(
      "The logbook",
      "Frequencies, times and signal strength in tidy columns. The same line repeats on every page, at seventeen minutes past each hour: “Numbers again. Same voice. Same numbers.”",
    ),
  },
  {
    id: "905-valves",
    space: "905",
    node: "interactive_valves",
    kind: "inspect",
    label: "The valves on top of the set",
    content: f(
      "The valves",
      "Three glass valves stand in sockets on top of the set, the old kind that must warm up before anything can be heard. One has been replaced: its glass is newer than the others.",
    ),
  },
  {
    id: "905-pad",
    space: "905",
    node: "interactive_notepad",
    kind: "inspect",
    label: "The notepad",
    content: f(
      "The notepad",
      "A notepad on the logbook, covered in pairs of numbers written in pencil, the same two pairs over and over, pressed harder each time. Under them, crossed out: “a phone number? a room?” In the corner, a tiny window drawn in pencil, four panes, one shaded in.",
    ),
  },
  {
    id: "905-dial",
    space: "905",
    node: "interactive_tuning_dial",
    kind: "toggle",
    label: "The tuning dial",
    content: f(
      "The tuning dial",
      "You turn the set on. The valves warm, the dial glows amber, and the needle drifts to the frequency pencilled on the glass. Static fills the room, like rain.",
    ),
    effects: [
      { type: "setState", node: "interactive_tuning_dial", state: "on" },
      { type: "reveal", id: "905-voice" },
    ],
  },
  {
    id: "905-voice",
    space: "905",
    node: "interactive_radio_set",
    kind: "link",
    hidden: true,
    sound: "numbers",
    label: "Wait for seventeen past",
    content: f(
      "The voice at seventeen past",
      "You wait. At seventeen minutes past the hour, a woman's voice comes up through the static, calm and recorded: “One seven. Zero three. One seven. Zero three.” Then only static again. The seventeenth day of the third month.",
    ),
  },
  // CP46 (07 §6): a daily-release echo on odd days.
  {
    id: "905-echo-numbers",
    space: "905",
    node: "interactive_notepad",
    kind: "read",
    echo: true,
    when: { type: "all", of: [{ type: "afterRelease" }, { type: "cycleParity", parity: "odd" }] },
    label: "The newest numbers",
    content: f(
      "The newest numbers",
      "A new line on the notepad, under the old pairs, in fresh pencil.",
    ),
  },
  {
    id: "905-old-set",
    space: "905",
    node: "interactive_old_set",
    kind: "inspect",
    label: "The older set on the bookcase",
    content: f(
      "The older set",
      "A second radio, older and heavier, its back off and its valves gone. A strip of tape on the case says, in the same hand as the logbook: “First heard it on this one.”",
    ),
  },
];
