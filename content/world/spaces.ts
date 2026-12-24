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
      doorway: "The doorway",
      bed: "The edge of the bed",
      desk: "The desk",
      window: "The window",
    },
  },
};
