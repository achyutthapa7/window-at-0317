import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  PlaneGeometry,
  type Mesh,
} from "three";
import { S_WINDOW } from "@/scene/building/windowSize";
import { kelvinToLinear } from "@/scene/materials/kelvin";
import { createInteriorMaterial, type InteriorAtlas } from "@/scene/materials/interiorMapping";
import type { FrameVariant } from "@/shared/slots/fromGltf";
import { lifeCode, type LifeChoice } from "@/scene/life/pick";
import { STATE_CODE, type SlotState } from "./slotStates";
import { slotLook, type SceneSlot } from "./windowSlots";

/**
 * Imperative instancing for every window (one draw for glass + interiors, one per
 * frame variant). Kept out of React components: these are mutable GPU-side objects.
 */
export type WindowSet = {
  glass: InstancedMesh;
  doors: InstancedMesh;
  frames: InstancedMesh[];
  slots: SceneSlot[];
  doorSlots: SceneSlot[];
};

/** Glazed balcony door of a loggia room (BUILDING_SPEC §4.2; kit/facade.py). */
const DOOR = { w: 0.9, h: 2.2 } as const;

function roomAttributes(
  im: InstancedMesh,
  slots: SceneSlot[],
  atlas: InteriorAtlas,
  door: boolean,
  life: LifeChoice,
) {
  const params = new Float32Array(slots.length * 4);
  const offset = new Float32Array(slots.length * 2);
  const loops = new Float32Array(slots.length);
  slots.forEach((s, i) => {
    im.setMatrixAt(i, door ? s.door!.matrix : s.matrix);
    const look = slotLook(s.id, atlas.cols * atlas.rows);
    params.set([0, look.room, look.curtain, look.seed], i * 4);
    if (door) offset.set(s.door!.offset, i * 2);
    else loops[i] = lifeCode(s.id, life); // CP45: the loops live in the window pane only
  });
  im.geometry.setAttribute("aLife", new InstancedBufferAttribute(loops, 1));
  im.geometry.setAttribute(
    "aTint",
    new InstancedBufferAttribute(new Float32Array(slots.length * 3), 3),
  );
  im.geometry.setAttribute("aParams", new InstancedBufferAttribute(params, 4));
  im.geometry.setAttribute("aOffset", new InstancedBufferAttribute(offset, 2));
}

const KELVIN: Record<SlotState, number> = {
  dark: 2900,
  inhabited: 2900,
  archived: 3000,
  current: 2700,
  expectant: 2700,
  removed: 2900,
  cooling: 2850,
  pointed: 2650,
};
/** Frames have no lightmap: night fill plus warmth from the room behind them. */
const FRAME_FILL: Record<SlotState, number> = {
  dark: 1,
  inhabited: 1.9,
  archived: 1.4,
  current: 2.6,
  expectant: 1.1,
  removed: 1,
  cooling: 2,
  pointed: 2.3,
};

export function createWindows(
  slots: SceneSlot[],
  atlas: InteriorAtlas,
  kit: Partial<Record<FrameVariant, Mesh>>,
  life: LifeChoice = { sway: [], silhouette: [], switching: [] },
): WindowSet {
  const material = createInteriorMaterial(atlas); // shared by windows and doors
  const glass = new InstancedMesh(
    new PlaneGeometry(S_WINDOW.w, S_WINDOW.h),
    material,
    slots.length,
  );
  glass.name = "WINDOWS";
  roomAttributes(glass, slots, atlas, false, life);
  const doorSlots = slots.filter((s) => s.door);
  const doors = new InstancedMesh(new PlaneGeometry(DOOR.w, DOOR.h), material, doorSlots.length);
  doors.name = "DOORS";
  roomAttributes(doors, doorSlots, atlas, true, life);

  const frames: InstancedMesh[] = [];
  for (const [variant, mesh] of Object.entries(kit) as [FrameVariant, Mesh][]) {
    const members = slots.filter((s) => s.frame === variant);
    const source = mesh.material as MeshStandardMaterial;
    const material = new MeshBasicMaterial({
      color: source.color.clone().multiplyScalar(variant === "upvc" ? 0.03 : 0.07),
    });
    const im = new InstancedMesh(mesh.geometry, material, members.length);
    im.name = `FRAMES_${variant}`;
    members.forEach((s, i) => im.setMatrixAt(i, s.matrix));
    im.userData.members = members.map((s) => s.id);
    frames.push(im);
  }
  return { glass, doors, frames, slots, doorSlots };
}

function roomStates(
  im: InstancedMesh,
  slots: SceneSlot[],
  states: Readonly<Record<string, SlotState>>,
) {
  const tint = im.geometry.getAttribute("aTint") as InstancedBufferAttribute;
  const params = im.geometry.getAttribute("aParams") as InstancedBufferAttribute;
  slots.forEach((s, i) => {
    const state = states[s.id] ?? "dark";
    const kelvin = state === "inhabited" && s.kelvin > 0 ? s.kelvin : KELVIN[state];
    tint.setXYZ(i, ...kelvinToLinear(kelvin));
    params.setX(i, STATE_CODE[state]);
  });
  tint.needsUpdate = true;
  params.needsUpdate = true;
}

export function applyStates(set: WindowSet, states: Readonly<Record<string, SlotState>>) {
  roomStates(set.glass, set.slots, states);
  roomStates(set.doors, set.doorSlots, states);
  const warm = new Color();
  for (const im of set.frames) {
    (im.userData.members as string[]).forEach((id, i) => {
      const state = states[id] ?? "dark";
      const [r, g, b] = kelvinToLinear(KELVIN[state]);
      const k = FRAME_FILL[state];
      im.setColorAt(
        i,
        warm
          .setRGB(
            1 + (r - 1) * (k - 1) * 0.5,
            1 + (g - 1) * (k - 1) * 0.5,
            1 + (b - 1) * (k - 1) * 0.5,
          )
          .multiplyScalar(k),
      );
    });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
}

export function setWindowTime(set: WindowSet, seconds: number, life = false) {
  const material = set.glass.material as { uniforms?: Record<string, { value: unknown }> };
  if (material.uniforms?.uTime) material.uniforms.uTime.value = seconds;
  if (material.uniforms?.uLife) material.uniforms.uLife.value = life ? 1 : 0;
}

/** CP19: how far the previous window has cooled during the release (0 → 1). */
export function setWindowCool(set: WindowSet, cool: number) {
  const material = set.glass.material as { uniforms?: Record<string, { value: unknown }> };
  if (material.uniforms?.uCool) material.uniforms.uCool.value = cool;
}

/** CP58: the pointed window's glint (world centre and strength 0..1; 0 = none). */
export function setWindowHover(set: WindowSet, centre: readonly number[] | null, strength: number) {
  const material = set.glass.material as { uniforms?: Record<string, { value: unknown }> };
  const u = material.uniforms?.uHover;
  if (!u) return;
  const v = u.value as number[];
  v[0] = centre?.[0] ?? 0;
  v[1] = centre?.[1] ?? 0;
  v[2] = centre?.[2] ?? 0;
  v[3] = centre ? strength : 0;
}

const ZERO = new Matrix4().makeScale(0, 0, 0);

/** Hides one slot's instanced pane and frame (the hero rig replaces them). */
/** Hides the instanced pane and frame of these slots (the hero's; CP50: a room's). */
export function hideSlot(set: WindowSet, hidden: string | readonly string[] | null) {
  const gone = new Set(hidden === null ? [] : typeof hidden === "string" ? [hidden] : hidden);
  set.slots.forEach((s, i) => set.glass.setMatrixAt(i, gone.has(s.id) ? ZERO : s.matrix));
  set.glass.instanceMatrix.needsUpdate = true;
  for (const im of set.frames) {
    const members = im.userData.members as string[];
    members.forEach((id, i) => {
      const s = set.slots.find((x) => x.id === id)!;
      im.setMatrixAt(i, gone.has(id) ? ZERO : s.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  }
}
