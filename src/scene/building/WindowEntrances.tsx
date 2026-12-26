"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  type Camera,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  Raycaster,
  Vector2,
  Vector3,
} from "three";
import { ROOM_STAGES, type RoomId } from "@content/world/stage";
import { actionable, type WindowRole, windowRole } from "@content/world/windows";
import { ASSETS } from "@/scene/assets";
import { entrances, type HoveredWindow } from "@/scene/interaction/entrances";
import { extendLoader } from "@/scene/loaders";
import { BUILDING_SLOTS } from "@/shared/slots/building.generated";
import type { SlotState } from "./slotStates";
import { S_WINDOW } from "./windowSize";

type Props = {
  building: Object3D;
  /** The spaces that can be entered now (the shell leaves out a locked 307). */
  rooms: readonly RoomId[];
  /** The windows' states: which one is today's, which are archived, which are lit. */
  states: Readonly<Record<string, SlotState>>;
  /** False while a visit, a glimpse or the reader owns the camera: nothing is pointable. */
  active: boolean;
};

/** Hit areas (metres), a little larger than the opening so touch can hit them. */
const WINDOW = { w: S_WINDOW.w + 0.4, h: S_WINDOW.h + 0.4 };
const DOOR = { w: 1.5, h: 2.6 };
const HIDDEN = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const LIT: ReadonlySet<SlotState> = new Set(["inhabited", "current", "cooling", "pointed"]);

/**
 * Test hook (D82): when a test sets `window.__w0317Probe` before the page loads, the
 * screen position of each entrance (by room) and each window (by slot) that faces the
 * camera is published on it, so a browser test can point at one. Visitors never set it.
 */
type Probe = {
  entrances?: Record<string, { x: number; y: number }>;
  windows?: Record<string, { x: number; y: number }>;
};
const probeOf = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { __w0317Probe?: Probe }).__w0317Probe;

type Proxy = { key: string; door: RoomId | null; mesh: Mesh; centre: Vector3; normal: Vector3 };

/**
 * CP58 (docs/09 §1, §4; D87): every window of the building answers the pointer, and the
 * stairwell's street door too. An invisible proxy sits on each `WIN_*` locator (from
 * the GLB, never hard-coded). The stage takes no pointer events (D66), so the page
 * queues the pointer in `entrances` and this raycasts the proxies that face the camera
 * once per frame (the building is a block: a window facing you is not hidden by it).
 * A hover publishes the window and its role (the hint names it; it glints; a room's
 * window warms and its room starts loading); a tap does what the role says: a room is
 * entered (the shell changes the URL), today's window opens the reader, an archived one
 * the archive, a glimpse brings the camera to the glass. A plain window only answers.
 */
export function WindowEntrances({ building, rooms, states, active }: Props) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const ray = useMemo(() => new Raycaster(), []);
  const ndc = useMemo(() => new Vector2(), []);
  const last = useRef<{ x: number; y: number } | null>(null);
  // Built in one pure step (the group and its proxies together): React may run this
  // twice and keep one result (dev StrictMode). Filling a shared group as a side effect
  // left the kept proxies outside the scene, so no window answered under `npm run dev`.
  const { group, proxies } = useMemo(() => {
    // Never drawn (243 planes would be 243 draw calls); three.js raycasts invisible
    // objects all the same, and their world matrices still follow the scene.
    const group = Object.assign(new Group(), { visible: false });
    building.updateMatrixWorld(true);
    const door = rooms.includes("stairwell")
      ? [{ key: ROOM_STAGES.stairwell.anchor, door: "stairwell" as RoomId }]
      : [];
    const keys = [...BUILDING_SLOTS.map((s) => ({ key: s.id, door: null })), ...door];
    const proxies = keys.flatMap(({ key, door }): Proxy[] => {
      const node = building.getObjectByName(key);
      if (!node) return [];
      const size = door ? DOOR : WINDOW;
      const mesh = new Mesh(new PlaneGeometry(size.w, size.h), HIDDEN);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(node.matrixWorld).multiply(new Matrix4().makeTranslation(0, 0, 0.12));
      mesh.userData.key = key;
      group.add(mesh);
      const centre = new Vector3().setFromMatrixPosition(node.matrixWorld);
      const normal = new Vector3(0, 0, 1).transformDirection(node.matrixWorld);
      return [{ key, door, mesh, centre, normal }];
    });
    return { group, proxies };
  }, [building, rooms]);
  const byKey = useMemo(() => new Map(proxies.map((p) => [p.key, p])), [proxies]);
  const context = useMemo(() => {
    const current = Object.keys(states).find((id) => states[id] === "current") ?? null;
    const archived = new Set(Object.keys(states).filter((id) => states[id] === "archived"));
    return { current, archived, enterable: new Set(rooms) };
  }, [states, rooms]);
  useEffect(
    () => () => {
      for (const p of proxies) p.mesh.geometry.dispose();
    },
    [proxies],
  );
  useEffect(() => {
    if (active) return;
    entrances.hoverWindow(null);
    entrances.glint = null;
    last.current = null;
    document.body.style.cursor = "";
  }, [active]);

  const facing = (p: Proxy) => p.normal.dot(camera.position.clone().sub(p.centre)) > 0;
  const describe = (p: Proxy): HoveredWindow => {
    const role: WindowRole = p.door ? { kind: "room", room: p.door } : windowRole(p.key, context);
    return { slot: p.key, role, lit: LIT.has(states[p.key] ?? "dark") };
  };
  const hit = (at: { x: number; y: number }): Proxy | null => {
    ray.setFromCamera(ndc.set(at.x, at.y), camera);
    const hits = ray.intersectObjects(
      proxies.filter(facing).map((x) => x.mesh),
      false,
    );
    const key = hits[0]?.object.userData.key as string | undefined;
    return key ? (byKey.get(key) ?? null) : null;
  };

  useFrame(({ size }) => {
    const probe = probeOf();
    if (probe) publish(probe, proxies, facing, camera, size, context.enterable);
    const tap = entrances.takeTap();
    if (!active) return;
    if (tap) {
      const p = hit(tap);
      const w = p ? describe(p) : null;
      if (w?.role.kind === "room") entrances.pick(w.role.room);
      else if (w && actionable(w.role)) entrances.pickWindow(w);
    }
    const at = entrances.pointer();
    if (at === last.current) return;
    last.current = at;
    const p = at ? hit(at) : null;
    const w = p ? describe(p) : null;
    entrances.glint = p ? p.centre.toArray() : null;
    if (w?.slot === entrances.get().window?.slot) return;
    entrances.hoverWindow(w);
    document.body.style.cursor = w && actionable(w.role) ? "pointer" : "";
    // A room's GLB, or (CP61) the glimpse sets', starts loading on hover.
    const role = w?.role;
    const room =
      role?.kind === "room"
        ? ASSETS.rooms[role.room]
        : role?.kind === "glimpse"
          ? ASSETS.glimpses.sets[role.glimpse]
          : undefined;
    if (room) useGLTF.preload(room.model, false, false, extendLoader(gl));
  });
  return <primitive object={group} />;
}

/** The test hook's positions: rooms by id (CP50) and every window by slot (CP58). */
function publish(
  probe: Probe,
  proxies: readonly Proxy[],
  facing: (p: Proxy) => boolean,
  camera: Camera,
  size: { width: number; height: number },
  enterable: ReadonlySet<RoomId>,
) {
  const rooms: Record<string, { x: number; y: number }> = {};
  const windows: Record<string, { x: number; y: number }> = {};
  for (const x of proxies) {
    if (!facing(x)) continue;
    const p = x.centre.clone().project(camera);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) continue;
    const at = { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
    windows[x.key] = at;
    const room = x.door ?? ANCHOR_ROOM.get(x.key);
    if (room && enterable.has(room)) rooms[room] = at;
  }
  probe.entrances = rooms;
  probe.windows = windows;
}

const ANCHOR_ROOM: ReadonlyMap<string, RoomId> = new Map(
  (Object.keys(ROOM_STAGES) as RoomId[]).map((id) => [ROOM_STAGES[id].anchor, id]),
);
