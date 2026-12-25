import { ROOM_STAGES, type RoomId } from "./stage";

/**
 * The window registry (CP58, docs/09 §1 and §4, D87): what every window of the building
 * does when it is pointed at and clicked. Ids only, so the scene may import it; the
 * words live in `glimpses.ts` and `spaces.ts` (DOM only). Positions and orientations are
 * never written here: they come from each window's locator in the building GLB
 * (`WIN_F<floor>_B<bay>_<facade>`, BUILDING_SPEC §5), and so does the entry pose.
 *
 * Tiers (D87): **A** a room you enter through the window; **B** a glimpse, where the
 * camera comes up to the glass and looks in, then goes back; **C** any other window,
 * which answers the pointer with a faint glint and a line in the hint. Today's window
 * and the archive's windows keep their own meaning and win over every tier.
 */
export type WindowRole =
  | { readonly kind: "current" }
  | { readonly kind: "archived" }
  | { readonly kind: "room"; readonly room: RoomId }
  | { readonly kind: "glimpse"; readonly glimpse: GlimpseId }
  | { readonly kind: "plain" };

/**
 * Tier B windows, by slot. Lit windows spread over the three facades and the floors,
 * away from the rooms. Any of them may become a day's window or an archived one; then
 * that meaning wins for as long as it lasts.
 */
export const GLIMPSE_SLOTS = {
  ironing: "WIN_F02_B05_A",
  cat: "WIN_F03_B06_A",
  chess: "WIN_F04_B07_A",
  stars: "WIN_F06_B06_A",
  piano: "WIN_F08_B03_A",
  suitcase: "WIN_F10_B05_A",
  uniform: "WIN_F03_B04_B",
  plants: "WIN_F08_B04_B",
  pencil: "WIN_F11_B02_B",
  numbers: "WIN_F04_B06_C",
  dancing: "WIN_F07_B07_C",
  candle: "WIN_F09_B06_C",
} as const;

export type GlimpseId = keyof typeof GLIMPSE_SLOTS;

export const GLIMPSE_IDS = Object.keys(GLIMPSE_SLOTS) as GlimpseId[];

const GLIMPSE_BY_SLOT: ReadonlyMap<string, GlimpseId> = new Map(
  GLIMPSE_IDS.map((id) => [GLIMPSE_SLOTS[id], id]),
);

/** The window an authored room is entered through (tier A), by slot. */
export const ROOM_BY_SLOT: ReadonlyMap<string, RoomId> = new Map(
  (Object.keys(ROOM_STAGES) as RoomId[])
    .filter((id) => ROOM_STAGES[id].anchor.startsWith("WIN_"))
    .map((id) => [ROOM_STAGES[id].anchor, id]),
);

export type RoleContext = {
  /** Today's released window, or null before the first release. */
  readonly current: string | null;
  /** Released windows from earlier days. */
  readonly archived: ReadonlySet<string>;
  /** The rooms that can be entered now (a locked 307 is left out). */
  readonly enterable: ReadonlySet<RoomId>;
};

/** What one window does now. Pure: the same slot and context always give the same role. */
export function windowRole(slot: string, ctx: RoleContext): WindowRole {
  if (slot === ctx.current) return { kind: "current" };
  if (ctx.archived.has(slot)) return { kind: "archived" };
  const room = ROOM_BY_SLOT.get(slot);
  if (room && ctx.enterable.has(room)) return { kind: "room", room };
  const glimpse = GLIMPSE_BY_SLOT.get(slot);
  if (glimpse) return { kind: "glimpse", glimpse };
  return { kind: "plain" };
}

/** Whether a click on a window of this role does something (the pointer becomes a hand). */
export const actionable = (role: WindowRole) => role.kind !== "plain";

/** A small stable hash of a slot id, to vary the words of plain windows without randomness. */
export function slotHash(slot: string): number {
  let h = 2166136261;
  for (let i = 0; i < slot.length; i++) h = Math.imul(h ^ slot.charCodeAt(i), 16777619);
  return h >>> 0;
}
