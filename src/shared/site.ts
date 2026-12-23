/**
 * Static, product-level copy and identity shared by metadata and UI.
 * The release schedule itself (03:17 UTC) is deliberately NOT here: it lives only
 * in `src/shared/time/cycle.ts` (CP17), the single source of release time math.
 */
export const site = {
  name: "The Window at 03:17",
  promise: "One building. One window. One moment. Every day.",
  description:
    "Once every day, at 03:17 UTC, one window in a quiet building opens and reveals a single anonymous human moment, the same for everyone in the world.",
} as const;
