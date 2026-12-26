/**
 * Frees a loaded asset (a room or a glimpse set) a moment after its component
 * unmounts, unless the same asset mounts again first.
 *
 * Why: in development React mounts, unmounts and remounts every component once
 * (StrictMode). Freeing at once cleared the GLB from the loader's cache, so the
 * remount suspended, loaded it again, mounted, was freed again… and the room never
 * showed under `npm run dev` (2026-12-26). A real unmount still frees it, a few
 * frames later.
 */
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const DELAY_MS = 100;

/** Call when the asset mounts: cancels a free scheduled by an immediate unmount. */
export function keepAsset(key: string) {
  const t = pending.get(key);
  if (t === undefined) return;
  clearTimeout(t);
  pending.delete(key);
}

/** Call when the asset unmounts: frees it unless `keepAsset(key)` runs first. */
export function freeAssetLater(key: string, free: () => void) {
  keepAsset(key);
  pending.set(
    key,
    setTimeout(() => {
      pending.delete(key);
      free();
    }, DELAY_MS),
  );
}
