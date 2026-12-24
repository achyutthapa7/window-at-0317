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
} as const satisfies Record<string, RoomStage>;

export type RoomId = keyof typeof ROOM_STAGES;

export const isRoomId = (id: string): id is RoomId => Object.hasOwn(ROOM_STAGES, id);
