"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Mesh, type Object3D } from "three";
import { createRainGlass, dropRain, keepRain, type RainGlass, setRain } from "@/scene/life/rain";

type Props = { scene: Object3D; still: boolean };

/**
 * CP45 (07 §7): rain on an apartment's window glass, high tier only. The room's glass
 * (setupRoom's faint tint) is swapped for the rain material while the room is shown,
 * and put back on unmount. The swap is re-checked every frame, because setupRoom runs
 * again when the room's lightmap arrives and resets the glass. The room root is the
 * window locator: its world matrix maps the glass into window space (metres).
 */
export function RainOnGlass({ scene, still }: Props) {
  const material = useMemo(() => createRainGlass(), []);
  const glass = useMemo(() => {
    const list: RainGlass[] = [];
    scene.traverse((o) => {
      if (o instanceof Mesh && /^HERO_Glass/.test(o.name)) list.push({ mesh: o, was: null });
    });
    return list;
  }, [scene]);
  useEffect(
    () => () => {
      dropRain(glass);
      material.dispose();
    },
    [glass, material],
  );
  useFrame(({ clock }) => {
    keepRain(glass, material);
    setRain(material, (scene.parent ?? scene).matrixWorld, still ? 0 : clock.elapsedTime);
  });
  return null;
}
