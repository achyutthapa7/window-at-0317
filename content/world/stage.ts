/**
 * Scene-facing room data (07 §4–5, CP39): ids and numbers only, no text, so the scene
 * may import it (CLAUDE.md: the scene holds no text). Room-local space is the room
 * GLB's: its anchor locator's (+Z out of the window or door, Y up, metres).
 *
 * A standpoint's view: yaw 0 looks out of the window (+Z); positive yaw turns left
 * (towards +X), pitch up is positive. Look-around is ±70° yaw and ±35° pitch (07 §2).
 */
export type Standpoint = {
  readonly id: string;
  readonly position: readonly [number, number, number];
  readonly yaw: number;
  readonly pitch: number;
};

export type RoomStage = {
  /**
   * The building locator the space sits at and is approached through: an apartment's
   * window, always a never-story slot (`WIN_*`, so the daily moment can never land in
   * it), or a shared space's own locator (`SPACE_*`, CP43: the stairwell, the roof).
   */
  readonly anchor: string;
  readonly standpoints: readonly Standpoint[];
};

export const ROOM_STAGES = {
  "602": {
    anchor: "WIN_F06_B02_C",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "doorway", position: [-0.9, -0.1, -4.1], yaw: 24, pitch: -6 },
      { id: "bed", position: [1.25, -0.5, -2.7], yaw: -140, pitch: -20 },
      { id: "desk", position: [-1.25, -0.1, -1.6], yaw: -40, pitch: -16 },
      { id: "window", position: [0.2, -0.15, -1.0], yaw: 0, pitch: -4 },
    ],
  },
  // CP41: the tea living room, over the street (facade A).
  "404": {
    anchor: "WIN_F04_B03_A",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "doorway", position: [-1.3, -0.1, -4.2], yaw: 30, pitch: -12 },
      { id: "armchair", position: [-0.85, -0.55, -2.2], yaw: 70, pitch: -8 },
      { id: "sideboard", position: [0.7, -0.1, -1.2], yaw: 105, pitch: -28 },
      { id: "window", position: [-0.3, -0.15, -0.9], yaw: 0, pitch: -4 },
    ],
  },
  // CP41: the study with letters, at the back (facade C).
  "811": {
    anchor: "WIN_F08_B09_C",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "doorway", position: [1.3, -0.1, -3.7], yaw: -35, pitch: -12 },
      { id: "desk", position: [-0.65, -0.2, -1.25], yaw: -90, pitch: -30 },
      { id: "case", position: [-0.5, -0.05, -2.0], yaw: 180, pitch: -8 },
      { id: "window", position: [0.3, -0.15, -0.9], yaw: 0, pitch: -4 },
    ],
  },
  // CP42: the photograph room, at the back on the second floor.
  "203": {
    anchor: "WIN_F02_B09_C",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "doorway", position: [1.3, -0.1, -3.4], yaw: -30, pitch: -2 },
      { id: "bench", position: [-0.9, -0.1, -2.7], yaw: 180, pitch: -16 },
      { id: "camera", position: [0.6, -0.15, -1.2], yaw: 0, pitch: -4 },
    ],
  },
  // CP42: the radio room, at the back on the ninth floor.
  "905": {
    anchor: "WIN_F09_B08_C",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "doorway", position: [0.8, -0.1, -3.6], yaw: 10, pitch: -10 },
      { id: "radio", position: [0.3, -0.1, -1.75], yaw: 90, pitch: -18 },
      { id: "window", position: [0.0, -0.15, -0.9], yaw: 0, pitch: -4 },
    ],
  },
  // CP44: the hidden apartment at the end of the clue chain, at the back on the third
  // floor (the one lit window in 203's print). Enterable once the world unlocks it.
  "307": {
    anchor: "WIN_F03_B01_C",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "doorway", position: [-1.2, -0.1, -3.9], yaw: 28, pitch: -10 },
      { id: "chairs", position: [0.0, 0.1, -2.5], yaw: 0, pitch: -16 },
      { id: "table", position: [0.6, -0.1, -1.3], yaw: -50, pitch: -30 },
    ],
  },
  // CP43: the stair tower, entered by its street door. Floor landings are at the front;
  // moves of more than a few metres (to the third floor) cut instead of gliding.
  stairwell: {
    anchor: "SPACE_STAIRWELL",
    standpoints: [
      { id: "entrance", position: [-0.1, 0.3, -0.5], yaw: 190, pitch: 4 },
      { id: "mailboxes", position: [0, 0.3, -2.4], yaw: -90, pitch: -24 },
      { id: "well", position: [0, 0.3, -2.5], yaw: 180, pitch: 60 },
      { id: "landing", position: [-1.0, 10.7, -0.85], yaw: 95, pitch: -6 },
    ],
  },
  // CP43: the main roof, through the stair tower's roof door.
  rooftop: {
    anchor: "SPACE_ROOFTOP",
    standpoints: [
      { id: "door", position: [-15.2, 0.5, -1.7], yaw: 100, pitch: -12 },
      { id: "bench", position: [-11.4, 0.26, -0.85], yaw: 0, pitch: -6 },
      { id: "telescope", position: [13.4, 0.65, -10.9], yaw: 140, pitch: -24 },
    ],
  },
} as const satisfies Record<string, RoomStage>;

export type RoomId = keyof typeof ROOM_STAGES;

/**
 * CP63 (D91): the moment room, the room behind whichever window is released today.
 * It is not a story space: it has no fixed anchor (the scene places it at the current
 * slot, so `anchor` is empty here), no "things here" and no fiction; its one object is
 * the page that opens the day's moment, and its DOM twin is the moment's own page.
 */
export const MOMENT_STAGES = {
  moment: {
    anchor: "",
    standpoints: [
      { id: "inside", position: [0, -0.12, -0.75], yaw: 180, pitch: -8 },
      { id: "table", position: [-0.55, -0.2, -1.55], yaw: -40, pitch: -34 },
      { id: "armchair", position: [1.1, -0.55, -1.7], yaw: -33, pitch: -6 },
      { id: "doorway", position: [1.55, -0.1, -3.9], yaw: -22, pitch: -8 },
    ],
  },
} as const satisfies Record<string, RoomStage>;
export const MOMENT_ROOM = "moment";
/** A room a visit can be in: a story space, or the moment room. */
export type VisitRoom = RoomId | typeof MOMENT_ROOM;
export const isMomentRoom = (room: VisitRoom | null): room is typeof MOMENT_ROOM =>
  room === MOMENT_ROOM;
/** The stage of any visit's room. */
export const stageOf = (room: VisitRoom): RoomStage =>
  isMomentRoom(room) ? MOMENT_STAGES.moment : ROOM_STAGES[room];

export const isRoomId = (id: string): id is RoomId => Object.hasOwn(ROOM_STAGES, id);

/**
 * Spaces that stay closed until the clue chain opens them on this device (07 §5 step
 * 6, CP44): their page shows a locked door, the floor picker leaves them out, and the
 * 3D director does not enter them. The `unlock` effect lives in device-only progress.
 */
export const LOCKED_SPACES: ReadonlySet<RoomId> = new Set<RoomId>(["307"]);

/**
 * CP50 (brief §2): an apartment is entered through its window. The approach flies
 * through the opening to the `inside` standpoint (just inside the glass, looking into
 * the room); arrivals by the stairs start at the `doorway`.
 */
export const ENTRY_STANDPOINT = "inside";
export const DOOR_STANDPOINT = "doorway";

/** A move between standpoints longer than this (metres) cuts instead of gliding (CP43). */
export const CUT_DISTANCE = 4;
