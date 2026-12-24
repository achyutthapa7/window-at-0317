"use client";

import { useThree } from "@react-three/fiber";
import { use } from "react";
import type { Texture } from "three";
import { ktx2For } from "@/scene/loaders";

const cache = new Map<string, Promise<Texture>>();

/**
 * Loads KTX2 textures through the page's single shared KTX2 transcoder (the GLTF
 * loader uses the same one), so the Basis wasm and its workers load once. Suspends
 * until ready; results are cached per URL for the page's lifetime.
 */
export function useKtx2(urls: string[]): Texture[] {
  const gl = useThree((s) => s.gl);
  return urls.map((url) => {
    let p = cache.get(url);
    if (!p) {
      p = ktx2For(gl).loadAsync(url) as Promise<Texture>;
      cache.set(url, p);
    }
    return use(p);
  });
}

/** CP39: drop a texture from the cache and free its GPU memory (rooms unload). */
export function releaseKtx2(url: string) {
  const p = cache.get(url);
  cache.delete(url);
  void p?.then((t) => t.dispose());
}
