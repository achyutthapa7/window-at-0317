import type { RoomId } from "./stage";

/**
 * The DOM side of each space (07 §4): fiction written by the project, always labelled
 * "Fiction", never presented as a submission (CLAUDE.md invariant). The scene never
 * imports this file.
 */
export const FICTION_LABEL = "Fiction — part of the building";

export type Space = {
  readonly title: string;
  readonly kind: string;
  readonly intro: string;
  /** One label per standpoint id in `ROOM_STAGES`. */
  readonly standpoints: Readonly<Record<string, string>>;
};

export const SPACES: Readonly<Record<RoomId, Space>> = {
  "602": {
    title: "Apartment 602",
    kind: "The sleepless bedroom",
    intro:
      "A bedroom on the sixth floor, at the back of the building. The bed is unmade. " +
      "A phone lies face up on the nightstand, its screen still lit, and the clock beside " +
      "it reads 03:16. Small yellow notes cover the wall above the desk.",
    standpoints: {
      inside: "Inside the window",
      doorway: "The doorway",
      bed: "The edge of the bed",
      desk: "The desk",
      window: "The window",
    },
  },
  "404": {
    title: "Apartment 404",
    kind: "The tea living room",
    intro:
      "A living room on the fourth floor, over the street. An amber lamp burns behind two " +
      "armchairs. On the low table between them stand two cups, and a wall clock ticks " +
      "loudly into the quiet.",
    standpoints: {
      inside: "Inside the window",
      doorway: "The doorway",
      armchair: "His armchair",
      sideboard: "The sideboard",
      window: "The window",
    },
  },
  "811": {
    title: "Apartment 811",
    kind: "The study with letters",
    intro:
      "A study on the eighth floor, at the back of the building. Paper is everywhere: on " +
      "the desk, on the floor, in the pigeonholes of an old sorting case. A canvas post " +
      "bag hangs by the door. The lamp on the desk is off.",
    standpoints: {
      inside: "Inside the window",
      doorway: "The doorway",
      desk: "The desk",
      case: "The sorting case",
      window: "The window",
    },
  },
  "203": {
    title: "Apartment 203",
    kind: "The photograph room",
    intro:
      "A darkroom on the second floor, at the back of the building. A red safelight burns " +
      "over the bench, and everything is the colour of embers. Prints hang drying on two " +
      "lines across the room. A camera on a tripod stands at the window.",
    standpoints: {
      inside: "Inside the window",
      doorway: "The doorway",
      bench: "The bench",
      camera: "The camera",
    },
  },
  "905": {
    title: "Apartment 905",
    kind: "The radio room",
    intro:
      "A dark room on the ninth floor. An old shortwave set sits on the desk by the wall, " +
      "headphones beside it. A wire runs along the ceiling and out through the window " +
      "frame. The set is silent.",
    standpoints: {
      inside: "Inside the window",
      doorway: "The doorway",
      radio: "The radio",
      window: "The window",
    },
  },
  "307": {
    title: "Apartment 307",
    kind: "The room with the light",
    intro:
      "A flat on the third floor, at the back of the building. The furniture is under " +
      "dust sheets and the air smells of a room nobody lives in. Only one corner is kept: " +
      "two chairs at the window, side by side, and a small lamp on a table between them.",
    standpoints: {
      inside: "Inside the window",
      doorway: "The doorway",
      chairs: "Behind the chairs",
      table: "The table",
    },
  },
  stairwell: {
    title: "The stairwell",
    kind: "Stairs, timer lights, mailboxes",
    intro:
      "The stair tower at the end of the building, from the street door to the roof. " +
      "Timer lights burn on a few landings; the others are dark. Mailboxes line the wall " +
      "inside the door, and the stairs turn up round an open well, floor after floor.",
    standpoints: {
      entrance: "Inside the street door",
      mailboxes: "The mailboxes",
      well: "The foot of the stairs",
      landing: "The third floor",
    },
  },
  rooftop: {
    title: "The roof",
    kind: "The caretaker's garden",
    intro:
      "The flat roof above the eleventh floor. Someone grows tomatoes and herbs here in " +
      "old fruit crates. There is a bench facing the city, string lights, two water tanks " +
      "on legs, and at the far corner a telescope on a tripod.",
    standpoints: {
      door: "By the roof door",
      bench: "The bench",
      telescope: "The telescope",
    },
  },
};
