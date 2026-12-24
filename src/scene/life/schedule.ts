import { hash } from "@/shared/slots/catalog";

/**
 * Interior lights on a slow schedule (07 §7, CP45): each switching window has its own
 * cycle of 70–150 s and is lit for a part of it, from a phase fixed by its id. A
 * window changes at most twice a cycle, never flashes (a light switching on is one
 * step), and reduced motion freezes the schedule at its state at t = 0.
 */
export const MIN_PERIOD = 70;

export function cycleOf(id: string): { period: number; on: number; phase: number } {
  const h = hash(`life-cycle:${id}`);
  const period = MIN_PERIOD + (h % 5) * 20; // 70, 90, 110, 130 or 150 s
  const on = 0.35 + ((h >>> 3) % 4) * 0.1; // lit for 35–65 % of it
  const phase = ((h >>> 7) % 1000) / 1000;
  return { period, on, phase };
}

export function isOn(id: string, seconds: number): boolean {
  const { period, on, phase } = cycleOf(id);
  const t = seconds / period + phase;
  return t - Math.floor(t) < on;
}

/** The switching windows that are lit at this time, as a stable key for change checks. */
export function litAt(ids: readonly string[], seconds: number): string[] {
  return ids.filter((id) => isOn(id, seconds));
}
