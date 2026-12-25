import { type GlimpseId, slotHash } from "./windows";

/**
 * The words of the building's other windows (CP58, D87): fiction written by the project,
 * always labelled "Fiction" where it shows (CLAUDE.md invariant). The scene never
 * imports this file; it knows windows by id only (`windows.ts`).
 *
 * A glimpse is what you see when the camera comes up to a lit window and stops at the
 * glass: one small scene, no story to solve. A few of them touch the rooms' stories
 * (the numbers in 905, the pencil window, Ward 6), so the building feels like one place.
 */
export type Glimpse = {
  /** Named in the hint line when the window is pointed at. */
  readonly title: string;
  /** What you see through the glass. */
  readonly body: string;
};

export const GLIMPSES: Readonly<Record<GlimpseId, Glimpse>> = {
  ironing: {
    title: "A kitchen on the second floor",
    body:
      "A white shirt half ironed on the kitchen table, the collar done, the cuffs not yet. " +
      "The iron stands on its heel beside it. A second shirt waits on the back of a chair. " +
      "The radio is on, too quiet to hear from here.",
  },
  cat: {
    title: "A window with a cat in it",
    body:
      "A grey cat sits on the sill between a jar of pens and a dead basil plant, watching " +
      "the street. When the camera comes close it does not look at you. It is watching " +
      "something further down, by the bus stop, that you cannot see.",
  },
  chess: {
    title: "A chessboard on the fourth floor",
    body:
      "A game of chess by the window, halfway through, both chairs pulled up. Whoever lives " +
      "here plays both sides: a white move, then the board turned round. There is a second " +
      "cup of tea on the other side, untouched, with the saucer on top to keep it warm.",
  },
  stars: {
    title: "A child's room, the light left on",
    body:
      "Plastic stars on the ceiling, the kind that glow after the light goes off, but the " +
      "light is still on. A small bed, empty, the covers thrown back, as if somebody got up " +
      "to find their parents and has not come back yet.",
  },
  piano: {
    title: "An upright piano",
    body:
      "Sheet music held open with a clothes peg. Someone has pencilled the fingering over " +
      "every note of one bar and nowhere else. The lid is up. The stool is warm-looking, " +
      "pushed back as if whoever played got up in a hurry.",
  },
  suitcase: {
    title: "A packed suitcase on the tenth floor",
    body:
      "A suitcase lies open on the bed, full and neat, a passport on top. Next to it, in a " +
      "pile, everything that would not fit: a framed photograph, a blue jumper, a mug with " +
      "a chipped handle. Nobody has decided yet.",
  },
  uniform: {
    title: "A uniform drying at a side window",
    body:
      "A nurse's tunic on a hanger, hooked over the curtain rail to dry, and a lanyard " +
      "looped over it. The card says Ward 6. The same ward as the woman in 602, though " +
      "the two of them have never passed each other on these stairs.",
  },
  plants: {
    title: "A room full of plants",
    body:
      "Pots crowd the sill, a big leafy plant fills the corner, and something trails " +
      "down from the curtain rod. A grow light hums violet on a shelf. Between the pots, a small " +
      "handwritten sign leans on a cup: “Water me Thursdays. Talk to me any day.”",
  },
  pencil: {
    title: "A window on the top floor, misted",
    body:
      "The glass is fogged from the inside, as if a kettle has just boiled. Someone has " +
      "drawn on it with a finger: a little window with four panes, and one pane rubbed " +
      "clear. The same drawing as the pencil ones elsewhere in the building.",
  },
  numbers: {
    title: "A radio on a windowsill",
    body:
      "A transistor radio on the sill, aerial pulled out toward the courtyard. Between the " +
      "stations it lands on a voice, reading numbers. One seven. Zero three. Its dial is " +
      "still lit, but the room behind it is empty, as if someone left it on and went out.",
  },
  dancing: {
    title: "A kitchen after a dance",
    body:
      "A small kitchen with the table pushed aside and the chairs back against the wall. A " +
      "tea towel lies on the floor between the fridge and the table, where somebody " +
      "dropped it. The radio is still on. Two people were dancing here a minute ago.",
  },
  candle: {
    title: "A candle in a dark room",
    body:
      "No lamp, only a candle on the table beside a birthday card, standing open. The " +
      "card has been written in, and the envelope addressed, and both have been left " +
      "there. The candle has burned down halfway.",
  },
};

/** Lines for a window with nothing more to show: lit ones, then dark ones. */
const LIT = [
  "Someone is still up",
  "A lamp left on behind the curtain",
  "A television's light on the ceiling",
  "Somebody's kitchen, the kettle on",
] as const;
const DARK = [
  "Dark. Whoever lives here is asleep",
  "The curtains are drawn",
  "Nobody home tonight",
  "A dark window",
] as const;

/** The hint for a plain window: chosen by the slot, so it never changes between visits. */
export function plainLine(slot: string, lit: boolean): string {
  const lines = lit ? LIT : DARK;
  return lines[slotHash(slot) % lines.length] ?? lines[0];
}

/** Hints for today's window and the archive's windows. */
export const CURRENT_HINT = "Tonight's window";
export const ARCHIVED_HINT = "An earlier window · in the archive";
