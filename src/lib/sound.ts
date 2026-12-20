import { useSyncExternalStore } from 'react';

// From portfolio_v2, without the recorded sounds of its easter egg.
// Small synthesised sound effects (no audio files). Browsers only let a page
// start audio after a click or a key press, so the audio context is created on
// the first one; until then every call is silent.

const KEY = 'sound';
const EVENT = 'soundchange';

let muted = (() => {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(KEY) === 'off';
  } catch {
    return false;
  }
})();

let ctx: AudioContext | null = null;
let out: GainNode | null = null;

function unlock() {
  if (muted || typeof AudioContext === 'undefined') return;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
  }
  if (ctx.state !== 'running') void ctx.resume();
}

// Guarded: the prerender step evaluates this module under Node.
if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'keydown', 'touchend']) {
    window.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

/** The audio graph, or null while sound is off or not yet allowed. */
function ready() {
  return !muted && ctx && out && ctx.state === 'running' ? { ctx, out } : null;
}

// Major pentatonic, two octaves up from G3: any sequence of these sounds fine.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/**
 * A bubble "bloop": a short sine that slides up. `pitch` goes from 0 (low) to
 * 1 (high) and is snapped to the scale.
 */
export function bloop(pitch: number) {
  const a = ready();
  if (!a) return;
  const { ctx, out } = a;
  const step = SCALE[Math.round(Math.min(1, Math.max(0, pitch)) * (SCALE.length - 1))]!;
  const f = 196 * Math.pow(2, step / 12);
  const t = ctx.currentTime;

  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f, t);
  osc.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.07);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.3, t + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + 0.15);
}

/** A cartoon spring: a wobbling tone that rises and dies out. */
export function boing() {
  const a = ready();
  if (!a) return;
  const { ctx, out } = a;
  const t = ctx.currentTime;
  const end = t + 0.5;

  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(120, t);
  osc.frequency.exponentialRampToValueAtTime(300, t + 0.3);

  // Wobble: a fast oscillator bends the pitch, less and less.
  const wobble = ctx.createOscillator();
  const depth = ctx.createGain();
  wobble.frequency.value = 17;
  depth.gain.setValueAtTime(70, t);
  depth.gain.exponentialRampToValueAtTime(1, end);
  wobble.connect(depth).connect(osc.frequency);

  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.35, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(env).connect(out);

  osc.start(t);
  wobble.start(t);
  osc.stop(end);
  wobble.stop(end);
}

export const isMuted = () => muted;

export function setMuted(value: boolean) {
  muted = value;
  try {
    localStorage.setItem(KEY, value ? 'off' : 'on');
  } catch {
    /* storage unavailable */
  }
  // Turning sound on is itself a click, so the context may start right away.
  if (value) void ctx?.suspend();
  else unlock();
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

export function useMuted(): boolean {
  return useSyncExternalStore(subscribe, isMuted, () => false);
}
