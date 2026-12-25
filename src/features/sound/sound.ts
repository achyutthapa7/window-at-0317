"use client";

import { useSyncExternalStore } from "react";
import { AMBIENCE, type Recipe, SHOTS } from "@content/world/sound";

/**
 * CP54 (docs/08 §9): sound, synthesised in the browser with Web Audio, so it needs no
 * file, no licence and no download. Off by default; the visitor's choice is kept on
 * this device (`w0317.sound`). Every sound that carries meaning has its words written
 * out where it plays (a "listen" item's body), so nothing depends on hearing it.
 */
const KEY = "w0317.sound";
let on = false;
let loaded = false;
let ctx: AudioContext | null = null;
let bed: { stop: () => void; room: string } | null = null;
let room: string | null = null;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    on = window.localStorage.getItem(KEY) === "on";
  } catch {
    on = false;
  }
}

function audio(): AudioContext | null {
  if (!on || typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noise(a: AudioContext, seconds = 2): AudioBuffer {
  const buf = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate);
  const d = buf.getChannelData(0);
  let s = 17;
  for (let i = 0; i < d.length; i++) {
    s = (s * 16807) % 2147483647; // deterministic: no Math.random in the mix
    d[i] = (s / 2147483647) * 2 - 1;
  }
  return buf;
}

/** Starts a looping bed from a recipe; returns its stop. */
function start(a: AudioContext, r: Recipe): () => void {
  const out = a.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(r.level, a.currentTime + 1.5);
  out.connect(a.destination);
  const stops: (() => void)[] = [];
  if (r.noise) {
    const src = a.createBufferSource();
    src.buffer = noise(a);
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = r.noise.type;
    f.frequency.value = r.noise.freq;
    f.Q.value = r.noise.q ?? 0.7;
    src.connect(f).connect(out);
    src.start();
    stops.push(() => src.stop());
  }
  for (const hz of r.tones ?? []) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.frequency.value = hz;
    g.gain.value = 0.15;
    o.connect(g).connect(out);
    o.start();
    stops.push(() => o.stop());
  }
  if (r.tick) {
    const id = window.setInterval(() => blip(a, out, r.tick!.hz, 0.012), r.tick.every * 1000);
    stops.push(() => window.clearInterval(id));
  }
  return () => {
    out.gain.linearRampToValueAtTime(0, a.currentTime + 0.4);
    window.setTimeout(() => stops.forEach((s) => s()), 450);
  };
}

function blip(a: AudioContext, to: AudioNode, hz: number, length: number, at = 0, level = 1) {
  const o = a.createOscillator();
  const g = a.createGain();
  const t = a.currentTime + at;
  o.frequency.value = hz;
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + length + 0.05);
}

function refresh() {
  const a = audio();
  if (bed && (!a || bed.room !== room)) {
    bed.stop();
    bed = null;
  }
  const r = room ? AMBIENCE[room] : undefined;
  if (a && r && !bed) bed = { stop: start(a, r), room: room! };
}

export const sound = {
  isOn: () => (load(), on),
  subscribe(fn: () => void) {
    load();
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  /** The visitor's choice (a press, so the browser lets audio start). */
  set(next: boolean) {
    on = next;
    try {
      window.localStorage.setItem(KEY, next ? "on" : "off");
    } catch {
      // storage disabled: the choice holds for this visit
    }
    refresh();
    for (const fn of listeners) fn();
  },
  /** The room the visitor is in (its ambience plays while sound is on). */
  enter(space: string | null) {
    room = space;
    refresh();
  },
};

/** A one-shot (content/world/sound.ts SHOTS): only while sound is on. */
export function playSound(id: string) {
  const a = audio();
  if (!a) return;
  const shot = SHOTS[id];
  if (!shot) return;
  shot.forEach(([hz, at, length], i) => blip(a, a.destination, hz, length, at, 0.18 - i * 0.002));
}

export const useSoundOn = () => useSyncExternalStore(sound.subscribe, sound.isOn, () => false);
