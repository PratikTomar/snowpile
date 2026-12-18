/**
 * One requestAnimationFrame loop shared by every in-element canvas (glass
 * frost, snow globe, scratch card, confetti). A subscriber returns `false` to
 * sleep; the loop stops entirely when everything sleeps, so idle components
 * cost nothing.
 */
export type TickFn = (dt: number) => boolean | void;

export interface Ticker {
  /** Wake a sleeping subscriber (and the loop). */
  wake(): void;
  stop(): void;
}

interface Sub {
  fn: TickFn;
  awake: boolean;
}

const subs = new Set<Sub>();
let raf = 0;
let last = 0;

function frame(now: number) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  let any = false;
  for (const s of subs) {
    if (!s.awake) continue;
    if (dt && s.fn(dt) === false) s.awake = false;
    else any = true;
  }
  if (any) raf = requestAnimationFrame(frame);
  else {
    raf = 0;
    last = 0;
  }
}

function kick() {
  if (raf || typeof requestAnimationFrame === 'undefined') return;
  last = 0;
  raf = requestAnimationFrame(frame);
}

export function tick(fn: TickFn): Ticker {
  const s: Sub = { fn, awake: true };
  subs.add(s);
  kick();
  return {
    wake() {
      if (!subs.has(s)) return;
      s.awake = true;
      kick();
    },
    stop() {
      subs.delete(s);
    },
  };
}

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Call `cb(visible)` as the element scrolls in and out of view. Returns an unsubscribe. */
export function onVisible(el: Element, cb: (visible: boolean) => void): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    cb(true);
    return () => {};
  }
  const io = new IntersectionObserver((entries) => cb(entries[entries.length - 1].isIntersecting), { rootMargin: '80px' });
  io.observe(el);
  return () => io.disconnect();
}
