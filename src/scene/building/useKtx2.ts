"use client";

import { useLoader, useThree } from "@react-three/fiber";
import type { Texture } from "three";
import { KTX2Loader } from "three-stdlib";
import { ASSETS } from "@/scene/assets";

/** Loads KTX2 textures through R3F's cache (suspends until ready). */
export function useKtx2(urls: string[]): Texture[] {
  const gl = useThree((s) => s.gl);
  return useLoader(KTX2Loader, urls, (loader) => {
    loader.setTranscoderPath(ASSETS.basisTranscoder).detectSupport(gl);
  });
}
