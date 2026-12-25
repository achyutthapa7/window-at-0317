import { publicEnv } from "@/shared/env";
import manifest from "./sounds.manifest.json";

/**
 * CP64 (D92): the rooms' recorded beds (CC0, docs/SOUND_LICENSES.md), built by
 * art/scripts/make_sounds.py. Each file holds its loop plus the loop's first second
 * again, so playing loopStart → loopStart + loop never includes the encoder's priming
 * silence at the file's start: the seam is inaudible.
 */
type Entry = { url: string; loop: number };
const BEDS: Readonly<Record<string, Entry>> = manifest;

/** Where in the file the loop starts (past any priming, within the repeated second). */
export const LOOP_START = 0.5;
/** Fades: a room's bed comes up over FADE_IN; the one it replaces goes over FADE_OUT. */
export const FADE_IN = 1.8;
export const FADE_OUT = 1.2;
/** The beds are levelled to -24 dBFS; this brings them to a quiet room's level. */
export const BED_GAIN = 0.55;

export function bedFor(space: string | null): { url: string; loop: number } | null {
  const e = space ? BEDS[space] : undefined;
  return e ? { url: `${publicEnv.NEXT_PUBLIC_ASSET_BASE_URL}/${e.url}`, loop: e.loop } : null;
}

const buffers = new Map<string, Promise<AudioBuffer>>();

/** Fetches and decodes a bed once per page; a failure is not cached (retry next time). */
export function loadBed(a: AudioContext, url: string): Promise<AudioBuffer> {
  let p = buffers.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`bed ${r.status}`);
        return r.arrayBuffer();
      })
      .then((data) => a.decodeAudioData(data));
    p.catch(() => buffers.delete(url));
    buffers.set(url, p);
  }
  return p;
}

/** Plays a decoded bed in a loop, fading in; returns its stop (a fade out). */
export function playBed(a: AudioContext, buffer: AudioBuffer, loop: number): () => void {
  const out = a.createGain();
  const now = a.currentTime;
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(BED_GAIN, now + FADE_IN);
  out.connect(a.destination);
  const src = a.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.loopStart = LOOP_START;
  src.loopEnd = Math.min(buffer.duration, LOOP_START + loop);
  src.connect(out);
  src.start(now, LOOP_START);
  return () => {
    const t = a.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(0, t + FADE_OUT);
    src.stop(t + FADE_OUT + 0.05);
  };
}
