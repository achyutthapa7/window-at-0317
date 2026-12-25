"use client";

import { sound, useSoundOn } from "./sound";

/**
 * CP54: the one sound control (docs/08 §9). Off by default; a press is the visitor's
 * choice and the gesture the browser needs before any audio. Sounds that carry meaning
 * are always written out too, so nothing is lost with it off.
 */
export function SoundToggle({ className }: { className?: string }) {
  const on = useSoundOn();
  return (
    <button type="button" className={className} aria-pressed={on} onClick={() => sound.set(!on)}>
      {on ? "Sound on" : "Sound off"}
    </button>
  );
}
