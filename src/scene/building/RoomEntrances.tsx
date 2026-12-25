"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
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
import { ASSETS } from "@/scene/assets";
import { entrances } from "@/scene/interaction/entrances";
import { extendLoader } from "@/scene/loaders";
import { S_WINDOW } from "./windowSize";

type Props = {
  building: Object3D;
  /** The spaces that can be entered now (the shell leaves out a locked 307). */
  rooms: readonly RoomId[];
  /** False while a visit or the reader owns the camera: nothing is pointable. */
  active: boolean;
};

/** Hit areas (metres), a little larger than the opening so touch can hit them. */
const WINDOW = { w: S_WINDOW.w + 0.4, h: S_WINDOW.h + 0.4 };
const DOOR = { w: 1.5, h: 2.6 };
const HIDDEN = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/**
 * Test hook (D82): when a test sets `window.__w0317Probe` before the page loads, the
 * screen position of each entrance that faces the camera is published on it, so a
 * browser test can point at a window. Visitors never set it; nothing else reads it.
 */
type Probe = { entrances?: Record<string, { x: number; y: number }> };
const probeOf = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { __w0317Probe?: Probe }).__w0317Probe;

/**
 * CP50 (brief §2): every room's window, and the stairwell's street door, can be
 * pointed at and clicked in the building. An invisible proxy sits on each locator. The
 * stage takes no pointer events (D66), so the page queues the pointer in `entrances`
 * and this raycasts the proxies once per frame. Only an entrance facing the camera
 * counts (the building is a block: one facing you is not hidden by it). A hover tells
 * `entrances` (the window warms, the DOM names the room) and starts loading the room;
 * a tap picks it (the shell changes the URL, exactly like the directory's link).
 */
export function RoomEntrances({ building, rooms, active }: Props) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const ray = useMemo(() => new Raycaster(), []);
  const ndc = useMemo(() => new Vector2(), []);
  const group = useMemo(() => new Group(), []);
  const last = useRef<{ x: number; y: number } | null>(null);
  const proxies = useMemo(() => {
    building.updateMatrixWorld(true);
    group.clear();
    return rooms.flatMap((id) => {
      const anchor = ROOM_STAGES[id].anchor;
      const node = anchor === "SPACE_ROOFTOP" ? null : building.getObjectByName(anchor);
      if (!node) return [];
      const size = anchor.startsWith("SPACE_") ? DOOR : WINDOW;
      const mesh = new Mesh(new PlaneGeometry(size.w, size.h), HIDDEN);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(node.matrixWorld).multiply(new Matrix4().makeTranslation(0, 0, 0.12));
      mesh.userData.room = id;
      group.add(mesh);
      const centre = new Vector3().setFromMatrixPosition(node.matrixWorld);
      const normal = new Vector3(0, 0, 1).transformDirection(node.matrixWorld);
      return [{ id, mesh, centre, normal }];
    });
  }, [building, rooms, group]);
  useEffect(
    () => () => {
      for (const p of proxies) p.mesh.geometry.dispose();
    },
    [proxies],
  );
  useEffect(() => {
    if (active) return;
    entrances.hover(null);
    document.body.style.cursor = "";
  }, [active]);

  const hit = (p: { x: number; y: number }): RoomId | null => {
    ray.setFromCamera(ndc.set(p.x, p.y), camera);
    const facing = proxies.filter((x) => x.normal.dot(camera.position.clone().sub(x.centre)) > 0);
    const hits = ray.intersectObjects(
      facing.map((x) => x.mesh),
      false,
    );
    return (hits[0]?.object.userData.room as RoomId | undefined) ?? null;
  };

  useFrame(({ size }) => {
    const probe = probeOf();
    if (probe) {
      const at: Record<string, { x: number; y: number }> = {};
      for (const x of proxies) {
        if (x.normal.dot(camera.position.clone().sub(x.centre)) <= 0) continue;
        const p = x.centre.clone().project(camera);
        if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) continue;
        at[x.id] = { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
      }
      probe.entrances = at;
    }
    const tap = entrances.takeTap();
    if (!active) return;
    if (tap) {
      const id = hit(tap);
      if (id) entrances.pick(id);
    }
    const p = entrances.pointer();
    if (p === last.current) return;
    last.current = p;
    const id = p ? hit(p) : null;
    if (id === entrances.get().hovered) return;
    entrances.hover(id);
    document.body.style.cursor = id ? "pointer" : "";
    const room = id ? ASSETS.rooms[id] : undefined;
    if (room) useGLTF.preload(room.model, false, false, extendLoader(gl));
  });
  return <primitive object={group} />;
}
