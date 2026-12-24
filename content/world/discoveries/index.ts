import type { Discovery } from "@/world/types";
import { DISCOVERIES_203 } from "./203";
import { DISCOVERIES_307 } from "./307";
import { DISCOVERIES_404 } from "./404";
import { DISCOVERIES_602 } from "./602";
import { DISCOVERIES_811 } from "./811";
import { DISCOVERIES_905 } from "./905";
import { DISCOVERIES_ROOFTOP } from "./rooftop";
import { DISCOVERIES_STAIRWELL } from "./stairwell";

/** Every discovery in the building (07 §5), in authored order. */
export const DISCOVERIES: readonly Discovery[] = [
  ...DISCOVERIES_602,
  ...DISCOVERIES_404,
  ...DISCOVERIES_811,
  ...DISCOVERIES_203,
  ...DISCOVERIES_905,
  ...DISCOVERIES_STAIRWELL,
  ...DISCOVERIES_307,
  ...DISCOVERIES_ROOFTOP,
];
