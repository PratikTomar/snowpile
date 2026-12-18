import { gradientLut } from '../core/math';
import { type Rng, createRng, range } from '../core/rng';

export const FIRE_LEVELS = 37;

/** Fire palette: index = heat (0..36) → RGBA, transparent at 0. */
export const FIRE_PALETTE = gradientLut(
  [
    [0, 0, 0, 0, 0],
    [0.08, 40, 6, 4, 70],
    [0.25, 120, 20, 6, 200],
    [0.45, 200, 48, 8, 245],
    [0.65, 236, 110, 20, 255],
    [0.82, 252, 180, 60, 255],
    [0.94, 255, 228, 150, 255],
    [1, 255, 250, 230, 255],
  ],
  FIRE_LEVELS,
);

export interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  ph: number;
}

export interface FireOptions {
  /** Flame height as a fraction of grid height (0..1). */
  height?: number;
  intensity?: number;
  rng?: Rng;
}

/**
 * Heat-propagation fire (the classic cellular "Doom" fire) plus embers.
 * Grid cell (0,0) is top-left; the bottom row is the fuel line.
 */
export class Fire {
  w: number;
  h: number;
  heat: Uint8Array;
  fuel: Float32Array;
  embers: Ember[] = [];
  height: number;
  intensity: number;
  wind = 0;
  rng: Rng;
  private t = 0;

  constructor(w: number, h: number, opts: FireOptions = {}) {
    this.rng = opts.rng ?? createRng();
    this.height = opts.height ?? 0.85;
    this.intensity = opts.intensity ?? 1;
    this.w = this.h = 0;
    this.heat = new Uint8Array(0);
    this.fuel = new Float32Array(0);
    this.resize(w, h);
  }

  resize(w: number, h: number) {
    w = Math.max(4, Math.floor(w));
    h = Math.max(4, Math.floor(h));
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.heat = new Uint8Array(w * h);
    this.fuel = new Float32Array(w).fill(1);
  }

  /** Feed the fire around column x (fanning it with the cursor). */
  stoke(x: number, radius: number, amount = 0.6) {
    for (let c = Math.max(0, Math.floor(x - radius)); c < Math.min(this.w, x + radius); c++) {
      this.fuel[c] = Math.min(1.6, this.fuel[c] + amount * (1 - Math.abs(c - x) / radius));
    }
  }

  burst(x: number, y: number, n = 24) {
    const rng = this.rng;
    for (let i = 0; i < n; i++) {
      const max = range(rng, 0.8, 2.2);
      this.embers.push({ x, y, vx: range(rng, -14, 14), vy: range(rng, -40, -14), life: max, max, ph: rng() * 6 });
    }
  }

  step(dt: number) {
    const { w, h, heat, rng } = this;
    this.t += dt;
    const top = FIRE_LEVELS - 1;
    // Fuel line: smooth noise across columns, faded at both ends.
    const base = (h - 1) * w;
    for (let x = 0; x < w; x++) {
      const edge = Math.min(1, Math.min(x, w - 1 - x) / (w * 0.12 + 1));
      const n = 0.72 + 0.28 * Math.sin(x * 0.21 + this.t * 2.3) * Math.sin(x * 0.07 - this.t * 1.1);
      this.fuel[x] += (1 - this.fuel[x]) * dt * 0.8;
      heat[base + x] = Math.round(top * Math.min(1, edge * n * this.intensity * this.fuel[x]));
    }
    // Probability of cooling by one level per row: higher = shorter flames.
    const cool = Math.min(1, top / Math.max(1, this.height * h));
    const drift = this.wind;
    for (let y = 1; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const src = y * w + x;
        const p = heat[src];
        if (p === 0) {
          heat[src - w] = 0;
          continue;
        }
        const r = (rng() * 3) | 0;
        let dx = x - r + 1 + (drift > 0 && rng() < drift ? 1 : drift < 0 && rng() < -drift ? -1 : 0);
        dx = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
        heat[(y - 1) * w + dx] = rng() < cool ? p - 1 : p;
      }
    }
    // Embers: spawn from hot spots near the top of the flames.
    if (rng() < dt * 6 * this.intensity) {
      const x = rng() * w;
      const max = range(rng, 1, 2.6);
      this.embers.push({ x, y: h * range(rng, 0.35, 0.8), vx: range(rng, -6, 6), vy: range(rng, -26, -12), life: max, max, ph: rng() * 6 });
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life -= dt;
      e.vx += (Math.sin(this.t * 3 + e.ph) * 18 + this.wind * 40) * dt;
      e.vy -= 4 * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.life <= 0) this.embers.splice(i, 1);
    }
  }
}
