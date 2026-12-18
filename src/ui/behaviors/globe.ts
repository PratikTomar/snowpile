import { createRng, range } from '../../core/rng';
import { Flakes } from '../../sims/flakes';
import { Pile } from '../../sims/pile';
import { onVisible, reducedMotion, tick } from '../ticker';
import { type Behavior, fit, onResize, opt, part, seedOf } from './util';

export interface GlobeOptions {
  /** Snow particles in the globe. Default 220. */
  flakes?: number;
  /** Shake when the device is shaken (DeviceMotion, where allowed). */
  motion?: boolean;
  seed?: number;
}

export interface GlobeHandle extends Behavior {
  /** Shake the globe. Strength 0..1+. */
  shake(strength?: number): void;
}

const GRAIN = 0.55;

/**
 * A snow globe: drag or shake the dome and the settled snow swirls up, then
 * drifts down and piles on the ground again. Sleeps once everything settles.
 */
export function globe(el: HTMLElement, o: GlobeOptions = {}): GlobeHandle {
  let dome = el.querySelector<HTMLElement>(':scope > .wfx-globe__dome');
  const madeDome = !dome;
  if (!dome) {
    dome = document.createElement('div');
    dome.className = 'wfx-globe__dome';
    while (el.firstChild) dome.appendChild(el.firstChild);
    el.appendChild(dome);
  }
  const d = dome;
  const { el: base, made: madeBase } = part(el, 'wfx-globe__base', 'div');
  const { el: canvas, made: madeCanvas } = part(d, 'wfx-globe__snow', 'canvas');
  const { el: hint, made: madeHint } = part(el, 'wfx-sr', 'span');
  hint.removeAttribute('aria-hidden');
  hint.textContent = 'Snow globe. Press Enter or Space to shake it.';
  const hadTab = el.hasAttribute('tabindex');
  if (!hadTab) el.tabIndex = 0;
  el.classList.add('is-live');

  const cap = opt(el, 'flakes', o.flakes, 220);
  const rng = createRng(seedOf(el, o.seed));
  const fl = new Flakes({ capacity: cap, speed: 24, sway: 9, minSize: 1, maxSize: 2.4, rng });
  const pile = new Pile(100, { colW: 3, repose: 0.8, edgeRepose: 1e9, maxDepth: 16 });
  let ctx: CanvasRenderingContext2D | null = null;
  let w = 0;
  let h = 0;
  let stir = 0;
  let tilt = 0;
  let visible = true;
  let swirlDir = 1;

  // The ground is the top of an ellipse matching the CSS fallback mound.
  const ground = (x: number) => {
    const cx = w / 2;
    const rx = w * 0.6;
    const ry = h * 0.15;
    const cy = h * 0.97;
    const u = (x - cx) / rx;
    return cy - ry * Math.sqrt(Math.max(0, 1 - u * u));
  };

  const draw = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    // Ground plus pile, as one shape.
    const g = ctx.createLinearGradient(0, h * 0.7, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#d3e5f5');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const n = pile.cols;
    for (let c = 0; c <= n; c++) {
      const x = (c / n) * w;
      const k = Math.min(n - 1, c);
      const hh = (pile.h[Math.max(0, k - 1)] + pile.h[k] * 2 + pile.h[Math.min(n - 1, k + 1)]) / 4;
      ctx.lineTo(x, ground(x) - hh);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.beginPath();
    for (let i = 0; i < fl.n; i++) {
      const r = fl.r[i];
      ctx.moveTo(fl.x[i] + r, fl.y[i]);
      ctx.arc(fl.x[i], fl.y[i], r, 0, Math.PI * 2);
    }
    ctx.fill();
  };

  /** Lift a fraction of the settled snow back into the water. */
  const kick = (f: number) => {
    const n = pile.cols;
    for (let c = 0; c < n; c++) {
      const take = pile.h[c] * f;
      if (take <= 0) continue;
      pile.h[c] -= take;
      const x = ((c + 0.5) / n) * w;
      let k = Math.round(take / GRAIN + rng() - 0.5);
      while (k-- > 0) {
        const i = fl.spawn(x + range(rng, -2, 2), ground(x) - pile.h[c] - range(rng, 0, 4), rng(), range(rng, -60, 60), -range(rng, 60, 220) * Math.min(1.4, f + 0.4));
        if (i < 0) {
          pile.h[c] += (k + 1) * GRAIN;
          break;
        }
      }
    }
  };

  const t = tick((dt) => {
    if (!visible || !ctx) return false;
    stir *= Math.exp(-dt * 1.1);
    tilt *= Math.exp(-dt * 5);
    el.style.setProperty('--wfx-tilt', `${tilt.toFixed(2)}deg`);
    if (stir > 0.02) {
      // Swirl: a vortex around the centre whose strength decays with `stir`.
      const cx = w / 2;
      const cy = h * 0.5;
      const k = stir * 3.2 * swirlDir;
      for (let i = 0; i < fl.n; i++) {
        fl.vx[i] += -(fl.y[i] - cy) * k * dt;
        fl.vy[i] += (fl.x[i] - cx) * k * dt - stir * 30 * dt;
      }
    }
    fl.step(dt, w, h, 0, (i) => {
      if (fl.y[i] < 6 && fl.vy[i] < 0) fl.vy[i] *= -0.4;
      const x = fl.x[i];
      if (x < 0 || x > w) return false;
      return fl.y[i] >= ground(x) - pile.heightAt(x) && pile.deposit(x, GRAIN);
    });
    pile.relax(1);
    draw();
    return fl.n > 0 || stir > 0.02 || Math.abs(tilt) > 0.05;
  });

  const stopSize = onResize(d, (nw, nh) => {
    if (Math.abs(nw - w) < 2 && Math.abs(nh - h) < 2) return;
    const first = !w;
    w = nw;
    h = nh;
    ctx = fit(canvas, w, h);
    pile.resize(w);
    if (first) {
      // Start settled, with a little snow still drifting down.
      const total = cap * 0.85;
      for (let i = 0; i < total; i++) pile.deposit(w * (0.08 + rng() * 0.84), GRAIN);
      pile.relax(40);
      for (let i = 0; i < cap * 0.1; i++) fl.spawn(rng() * w, rng() * h * 0.7);
    }
    draw();
    if (!reducedMotion() || !first) t.wake();
  });
  const stopVis = onVisible(el, (v) => {
    visible = v;
    if (v && (fl.n || stir > 0.02)) t.wake();
  });

  const shake = (strength = 1) => {
    kick(Math.min(0.9, 0.35 + strength * 0.45));
    stir = Math.min(2, stir + strength * 0.9);
    swirlDir = rng() < 0.5 ? -1 : 1;
    if (!reducedMotion()) tilt = range(rng, -8, 8) * strength;
    t.wake();
  };

  // Drag the dome to shake it.
  let dragging = false;
  let lx = 0;
  let ly = 0;
  let lt = 0;
  const down = (e: PointerEvent) => {
    dragging = true;
    d.setPointerCapture?.(e.pointerId);
    lx = e.clientX;
    ly = e.clientY;
    lt = performance.now();
    kick(0.12);
    stir = Math.max(stir, 0.25);
    t.wake();
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(8, now - lt) / 1000;
    const vx = (e.clientX - lx) / dt;
    const vy = (e.clientY - ly) / dt;
    lx = e.clientX;
    ly = e.clientY;
    lt = now;
    const speed = Math.hypot(vx, vy);
    if (speed > 250) {
      kick(Math.min(0.25, speed / 9000));
      stir = Math.min(2, stir + speed / 6000);
      swirlDir = vx >= 0 ? 1 : -1;
    }
    if (!reducedMotion()) tilt = Math.max(-12, Math.min(12, tilt + vx / 400));
    fl.gust(e.clientX - d.getBoundingClientRect().left, e.clientY - d.getBoundingClientRect().top, w * 0.4, vx * 0.15, vy * 0.15);
    t.wake();
  };
  const up = () => (dragging = false);
  const key = (e: KeyboardEvent) => {
    if (e.target !== el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    shake(1);
  };
  let lastMotion = 0;
  const onMotion = (e: DeviceMotionEvent) => {
    const a = e.acceleration;
    if (!a) return;
    const m = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
    const now = performance.now();
    if (m > 14 && now - lastMotion > 400) {
      lastMotion = now;
      shake(Math.min(1.2, m / 25));
    }
  };
  d.addEventListener('pointerdown', down);
  d.addEventListener('pointermove', move);
  d.addEventListener('pointerup', up);
  d.addEventListener('pointercancel', up);
  el.addEventListener('keydown', key);
  const motion = opt(el, 'motion', o.motion, false) && typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  if (motion) window.addEventListener('devicemotion', onMotion);

  return {
    shake,
    destroy() {
      t.stop();
      stopSize();
      stopVis();
      d.removeEventListener('pointerdown', down);
      d.removeEventListener('pointermove', move);
      d.removeEventListener('pointerup', up);
      d.removeEventListener('pointercancel', up);
      el.removeEventListener('keydown', key);
      if (motion) window.removeEventListener('devicemotion', onMotion);
      el.classList.remove('is-live');
      el.style.removeProperty('--wfx-tilt');
      if (!hadTab) el.removeAttribute('tabindex');
      if (madeCanvas) canvas.remove();
      if (madeHint) hint.remove();
      if (madeBase) base.remove();
      if (madeDome) {
        while (d.firstChild) el.insertBefore(d.firstChild, d);
        d.remove();
      }
    },
  };
}
