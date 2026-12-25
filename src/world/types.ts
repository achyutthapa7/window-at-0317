/**
 * The discovery model (07 §5, CP40). Pure data: no React, no three, no DOM. All text
 * is fiction, written by the project, and only ever rendered as DOM.
 */
/**
 * CP54 (docs/08 §7): "open" opens a container (a drawer, a box, a compartment) and
 * shows what is inside; "listen" is a sound, always with its words written out (sound
 * is off by default, and the words are the item).
 */
export type Kind = "look" | "inspect" | "read" | "toggle" | "link" | "open" | "listen";

export type Condition =
  | { type: "found"; id: string }
  | { type: "allFound"; ids: readonly string[] }
  /** The current cycle's window has been released (public, server-derived). */
  | { type: "afterRelease" }
  /** The current cycle date (YYYY-MM-DD) lies in [from, to], inclusive. */
  | { type: "dateRange"; from: string; to: string }
  /** Days since 1970-01-01 of the current cycle date are even or odd. */
  | { type: "cycleParity"; parity: "even" | "odd" }
  /** CP46: every one of these holds (e.g. after the release, on an even day). */
  | { type: "all"; of: readonly Condition[] }
  /** CP54: the visitor has been inside this space on this device. */
  | { type: "visited"; space: string };

export type Effect =
  /** Makes a `hidden` discovery available. */
  | { type: "reveal"; id: string }
  /** Sets a scene node's state (e.g. a lamp "on"); the scene receives ids only. */
  | { type: "setState"; node: string; state: string }
  /** Makes a space enterable (07 §5: 307 at the end of the chain). */
  | { type: "unlock"; space: string };

export type Discovery = {
  readonly id: string;
  readonly space: string;
  /** The GLB node this item is attached to (taps on it find it). */
  readonly node: string;
  readonly kind: Kind;
  /** Never a glowing marker: "subtle" = cursor/focus affordance only. */
  readonly hint?: "subtle" | "none";
  /** Not available until revealed by another discovery's effect. */
  readonly hidden?: boolean;
  readonly when?: Condition;
  /**
   * CP46 (07 §6): a daily-release echo, outside the room's authored mix. Its body is
   * written from the public cycle date (content/world/echoes.ts); it never holds
   * anything of the day's moment.
   */
  readonly echo?: true;
  /** A short neutral name for the "things here" list (no spoilers). */
  readonly label: string;
  readonly content: { readonly title: string; readonly body: string; readonly source: "fiction" };
  readonly effects?: readonly Effect[];
  /**
   * CP54: listed but shut until `until` holds (a locked box, a drawer that sticks).
   * Until then it shows `body` (what stops it, never what is inside) and is not found.
   */
  readonly locked?: { readonly until: Condition; readonly body: string };
  /** CP54: a "listen" item's sound (content/world/sound.ts); the body is its words. */
  readonly sound?: string;
};

/** Public context only: never unreleased data (CLAUDE.md invariant). */
export type PublicContext = { cycleDate: string | null; released: boolean };

/**
 * Device-only progress (`localStorage`, `w0317.found`): ids and timestamps. CP54 adds
 * the spaces visited (first visit only), for `visited` and the notebook's rooms.
 */
export type Progress = {
  readonly v: 1;
  readonly found: readonly { id: string; at: number }[];
  readonly visited?: readonly { space: string; at: number }[];
};
