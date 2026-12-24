"use client";

import type { WebGLRenderer } from "three";
import { KTX2Loader, MeshoptDecoder } from "three-stdlib";
import type { useGLTF } from "@react-three/drei";
import { ASSETS } from "./assets";

let ktx2: KTX2Loader | null = null;

/** One shared KTX2 transcoder (it runs workers): created once per page. */
export function ktx2For(gl: WebGLRenderer): KTX2Loader {
  if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath(ASSETS.basisTranscoder).detectSupport(gl);
  return ktx2;
}

/** drei `useGLTF` extendLoader: KTX2 textures + Meshopt geometry (D6, D54). */
type ExtendLoader = NonNullable<Parameters<typeof useGLTF>[3]>;

export const extendLoader =
  (gl: WebGLRenderer): ExtendLoader =>
  (loader) => {
    loader.setKTX2Loader(ktx2For(gl));
    loader.setMeshoptDecoder(MeshoptDecoder());
  };
