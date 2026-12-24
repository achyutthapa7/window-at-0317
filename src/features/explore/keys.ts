import type { OrbitInput } from "@/scene/interaction/explore";

/** Keyboard orbit (07 §8): arrows orbit, + and − zoom. Null for any other key. */
export function orbitKey(key: string): Partial<OrbitInput> | null {
  switch (key) {
    case "ArrowLeft":
      return { dYaw: 10 };
    case "ArrowRight":
      return { dYaw: -10 };
    case "ArrowUp":
      return { dPitch: 5 };
    case "ArrowDown":
      return { dPitch: -5 };
    case "+":
    case "=":
      return { zoom: 0.85 };
    case "-":
    case "_":
      return { zoom: 1 / 0.85 };
    default:
      return null;
  }
}

/** Keys typed into a field, or with a modifier, never move the camera. */
export function ignoresKeys(target: EventTarget | null, e: KeyboardEvent): boolean {
  if (e.altKey || e.ctrlKey || e.metaKey) return true;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}
