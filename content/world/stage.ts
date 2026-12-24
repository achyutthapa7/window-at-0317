/**
 * Scene-facing room data (07 §4–5, CP39): ids and numbers only, no text, so the scene
 * may import it (CLAUDE.md: the scene holds no text). Room-local space is the room
 * GLB's: its window's slot locator (+Z out of the window, Y up, metres).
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
  /** Its window: a never-story slot, so the daily moment can never land in it. */
  readonly slot: string;
  readonly standpoints: readonly Standpoint[];
};

export const ROOM_STAGES = {
  "602": {
    slot: "WIN_F06_B02_C",
    standpoints: [
      { id: "doorway", position: [-0.9, -0.1, -4.1], yaw: 24, pitch: -6 },
      { id: "bed", position: [0.75, -0.55, -3.0], yaw: -150, pitch: -22 },
      { id: "desk", position: [-1.25, -0.1, -1.6], yaw: -40, pitch: -16 },
      { id: "window", position: [0.2, -0.15, -1.0], yaw: 0, pitch: -4 },
    ],
  },
  // CP41: the tea living room, over the street (facade A).
  "404": {
    slot: "WIN_F04_B03_A",
    standpoints: [
      { id: "doorway", position: [-1.3, -0.1, -4.2], yaw: 30, pitch: -12 },
      { id: "armchair", position: [-0.85, -0.55, -2.2], yaw: 70, pitch: -8 },
      { id: "sideboard", position: [0.7, -0.1, -1.2], yaw: 105, pitch: -28 },
      { id: "window", position: [-0.3, -0.15, -0.9], yaw: 0, pitch: -4 },
    ],
  },
  // CP41: the study with letters, at the back (facade C).
  "811": {
    slot: "WIN_F08_B09_C",
    standpoints: [
      { id: "doorway", position: [1.3, -0.1, -3.7], yaw: -35, pitch: -12 },
      { id: "desk", position: [-0.65, -0.2, -1.25], yaw: -90, pitch: -30 },
      { id: "case", position: [-0.5, -0.05, -2.0], yaw: 180, pitch: -8 },
      { id: "window", position: [0.3, -0.15, -0.9], yaw: 0, pitch: -4 },
    ],
  },
  // CP42: the photograph room, at the back on the second floor.
  "203": {
    slot: "WIN_F02_B09_C",
    standpoints: [
      { id: "doorway", position: [1.3, -0.1, -3.4], yaw: -30, pitch: -2 },
      { id: "bench", position: [-0.9, -0.1, -2.7], yaw: 180, pitch: -16 },
      { id: "camera", position: [0.6, -0.15, -1.2], yaw: 0, pitch: -4 },
    ],
  },
  // CP42: the radio room, at the back on the ninth floor.
  "905": {
    slot: "WIN_F09_B08_C",
    standpoints: [
      { id: "doorway", position: [0.8, -0.1, -3.6], yaw: 10, pitch: -10 },
      { id: "radio", position: [0.3, -0.1, -1.75], yaw: 90, pitch: -18 },
      { id: "window", position: [0.0, -0.15, -0.9], yaw: 0, pitch: -4 },
    ],
  },
} as const satisfies Record<string, RoomStage>;

export type RoomId = keyof typeof ROOM_STAGES;

export const isRoomId = (id: string): id is RoomId => Object.hasOwn(ROOM_STAGES, id);
