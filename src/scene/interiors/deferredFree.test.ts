import { afterEach, describe, expect, it, vi } from "vitest";
import { freeAssetLater, keepAsset } from "./deferredFree";

describe("deferred asset free (dev StrictMode remounts)", () => {
  afterEach(() => vi.useRealTimers());

  it("keeps an asset that mounts again at once, frees one that does not", () => {
    vi.useFakeTimers();
    const free = vi.fn();
    // mount → unmount → mount (StrictMode): never freed
    freeAssetLater("room-404", free);
    keepAsset("room-404");
    vi.advanceTimersByTime(1000);
    expect(free).not.toHaveBeenCalled();
    // a real unmount: freed shortly after
    freeAssetLater("room-404", free);
    vi.advanceTimersByTime(1000);
    expect(free).toHaveBeenCalledTimes(1);
  });

  it("frees each asset once, however often it unmounts", () => {
    vi.useFakeTimers();
    const free = vi.fn();
    freeAssetLater("a", free);
    freeAssetLater("a", free);
    vi.advanceTimersByTime(1000);
    expect(free).toHaveBeenCalledTimes(1);
  });
});
