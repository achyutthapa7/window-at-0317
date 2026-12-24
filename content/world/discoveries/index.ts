import type { Discovery } from "@/world/types";
import { DISCOVERIES_404 } from "./404";
import { DISCOVERIES_602 } from "./602";
import { DISCOVERIES_811 } from "./811";

/** Every discovery in the building (07 §5), in authored order. */
export const DISCOVERIES: readonly Discovery[] = [
  ...DISCOVERIES_602,
  ...DISCOVERIES_404,
  ...DISCOVERIES_811,
];
