/**
 * Optional sound, synthesised with Web Audio (no files to load). Nothing plays
 * until you call `sound()`, and browsers hold it until the first click or key.
 */
import { isBrowser } from './stage';

export type SoundName = 'crackle' | 'pop' | 'crack' | 'shatter' | 'crunch' | 'boom' | 'chime';

export interface SoundOptions {
  /** 0..1. Default 0.4. */
  volume?: number;
  /** Keep a fire crackling in the background. Default false. */
  fire?: boolean;
  /** Play along with snowpile's own events (ice, gifts, frost, fireworks, shaken snow). Default true. */
  events?: boolean;
}

export interface SoundHandle {
  play(name: SoundName): void;
  /** Start or stop the background fire. */
  fire(on: boolean): void;
  setVolume(v: number): void;
  destroy(): void;
}

const EVENTS: Record<string, SoundName> = {
  'wfx:crack': 'crack',
  'wfx:shatter': 'shatter',
  'wfx:open': 'pop',
  'wfx:reveal': 'chime',
  'snowpile:burst': 'boom',
  'snowpile:shake': 'crunch',
};

export function sound(o: SoundOptions = {}): SoundHandle {
  const AC = isBrowser() ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC) return { play() {}, fire() {}, setVolume() {}, destroy() {} };
  const ctx = new AC();
  const out = ctx.createGain();
  out.gain.value = o.volume ?? 0.4;
  out.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const envelope = (at: number, peak: number, len: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    g.connect(out);
    return g;
  };
  /** A burst of filtered noise. */
  const hiss = (delay: number, len: number, freq: number, peak: number, type: BiquadFilterType = 'bandpass', q = 1) => {
    const at = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    s.connect(f).connect(envelope(at, peak, len));
    s.start(at, Math.random() * 0.5, len + 0.05);
  };
  const tone = (delay: number, len: number, from: number, to: number, peak: number, type: OscillatorType = 'sine') => {
    const at = ctx.currentTime + delay;
    const s = ctx.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(from, at);
    s.frequency.exponentialRampToValueAtTime(to, at + len);
    s.connect(envelope(at, peak, len));
    s.start(at);
    s.stop(at + len + 0.05);
  };
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const PLAY: Record<SoundName, () => void> = {
    crackle: () => hiss(0, rnd(0.01, 0.04), rnd(900, 4200), rnd(0.15, 0.6), 'bandpass', 3),
    pop() {
      tone(0, 0.12, 320, 900, 0.5);
      hiss(0, 0.05, 2400, 0.3);
    },
    crack() {
      for (let i = 0; i < 4; i++) hiss(i * rnd(0.01, 0.035), 0.03, rnd(2600, 5200), 0.6, 'bandpass', 4);
    },
    shatter() {
      hiss(0, 0.16, 3000, 0.7, 'highpass');
      for (let i = 0; i < 9; i++) tone(rnd(0.02, 0.4), rnd(0.12, 0.3), rnd(2200, 5600), rnd(2000, 5000), 0.09, 'triangle');
    },
    crunch() {
      for (let i = 0; i < 6; i++) hiss(i * 0.022, 0.05, rnd(500, 1500), 0.4);
    },
    boom() {
      tone(0, 0.6, 130, 38, 0.7);
      hiss(0, 0.5, 700, 0.35, 'lowpass');
      for (let i = 0; i < 8; i++) hiss(rnd(0.25, 0.9), 0.03, rnd(2000, 5000), 0.12, 'bandpass', 3);
    },
    chime() {
      [1047, 1319, 1568].forEach((f, i) => tone(i * 0.09, 0.9, f, f, 0.16));
    },
  };
  const play = (n: SoundName) => {
    if (ctx.state === 'running') PLAY[n]();
  };

  let timer = 0;
  const fire = (on: boolean) => {
    clearTimeout(timer);
    if (!on) return;
    const next = () => {
      if (!document.hidden) play('crackle');
      timer = window.setTimeout(next, Math.random() < 0.3 ? rnd(20, 60) : rnd(90, 420));
    };
    next();
  };

  // A burst of fireworks or several piles at once should not stack into noise.
  let last = 0;
  const onEvent = (e: Event) => {
    const now = performance.now();
    if (now - last < 45) return;
    last = now;
    play(EVENTS[e.type]);
  };
  const wake = () => void ctx.resume();
  const names = o.events === false ? [] : Object.keys(EVENTS);
  for (const n of names) document.addEventListener(n, onEvent);
  for (const n of ['pointerdown', 'keydown']) document.addEventListener(n, wake);
  wake();
  fire(!!o.fire);

  return {
    play,
    fire,
    setVolume: (v) => void (out.gain.value = Math.max(0, Math.min(1, v))),
    destroy() {
      clearTimeout(timer);
      for (const n of names) document.removeEventListener(n, onEvent);
      for (const n of ['pointerdown', 'keydown']) document.removeEventListener(n, wake);
      void ctx.close();
    },
  };
}
