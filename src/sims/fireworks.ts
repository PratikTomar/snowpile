import { TAU, hsl, type RGB } from '../core/math';
import { type Rng, createRng, pick, range } from '../core/rng';

export type BurstPattern = 'peony' | 'ring' | 'willow' | 'heart' | 'crossette' | 'palm';
export const PATTERNS: BurstPattern[] = ['peony', 'ring', 'willow', 'heart', 'crossette', 'palm'];

export interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ty: number;
  pattern: BurstPattern;
  hue: number;
}

export interface Flash {
  x: number;
  y: number;
  life: number;
  color: RGB;
}

export interface FireworksOptions {
  capacity?: number;
  /** Units per second² (scale with your coordinate system). */
  gravity?: number;
  /** Burst radius scale. */
  scale?: number;
  rng?: Rng;
}

/** Rockets that climb, then burst into pooled sparks. */
export class Fireworks {
  readonly cap: number;
  n = 0;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  life: Float32Array;
  max: Float32Array;
  drag: Float32Array;
  grav: Float32Array;
  /** Packed 0xRRGGBB colour. */
  col: Uint32Array;
  /** Sparks with split > 0 burst again (crossette) when they expire. */
  split: Uint8Array;
  rockets: Rocket[] = [];
  flashes: Flash[] = [];
  gravity: number;
  scale: number;
  rng: Rng;

  constructor(opts: FireworksOptions = {}) {
    const cap = (this.cap = opts.capacity ?? 5000);
    this.x = new Float32Array(cap);
    this.y = new Float32Array(cap);
    this.vx = new Float32Array(cap);
    this.vy = new Float32Array(cap);
    this.life = new Float32Array(cap);
    this.max = new Float32Array(cap);
    this.drag = new Float32Array(cap);
    this.grav = new Float32Array(cap);
    this.col = new Uint32Array(cap);
    this.split = new Uint8Array(cap);
    this.gravity = opts.gravity ?? 160;
    this.scale = opts.scale ?? 1;
    this.rng = opts.rng ?? createRng();
  }

  /** Launch from (x, groundY) toward height ty. */
  launch(x: number, groundY: number, ty: number, pattern?: BurstPattern, hue?: number) {
    const rng = this.rng;
    const h = Math.max(20, groundY - ty);
    // v² = 2gh for the rocket's own gravity (1.2g), so it peaks at ty.
    const vy = -Math.sqrt(2 * this.gravity * 1.2 * h);
    this.rockets.push({
      x,
      y: groundY,
      vx: range(rng, -12, 12) * this.scale,
      vy,
      ty,
      pattern: pattern ?? pick(rng, PATTERNS),
      hue: hue ?? rng() * 360,
    });
  }

  private spark(x: number, y: number, vx: number, vy: number, life: number, col: number, drag = 1.6, grav = 1, split = 0) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.life[i] = this.max[i] = life;
    this.drag[i] = drag;
    this.grav[i] = grav;
    this.col[i] = col;
    this.split[i] = split;
  }

  private kill(i: number) {
    const j = --this.n;
    this.x[i] = this.x[j];
    this.y[i] = this.y[j];
    this.vx[i] = this.vx[j];
    this.vy[i] = this.vy[j];
    this.life[i] = this.life[j];
    this.max[i] = this.max[j];
    this.drag[i] = this.drag[j];
    this.grav[i] = this.grav[j];
    this.col[i] = this.col[j];
    this.split[i] = this.split[j];
  }

  burst(x: number, y: number, pattern: BurstPattern, hue: number) {
    const rng = this.rng;
    const s = this.scale;
    const pack = (c: RGB) => (c[0] << 16) | (c[1] << 8) | c[2];
    const main = pack(hsl(hue, 0.95, 0.62));
    const alt = pack(hsl(hue + range(rng, 120, 200), 0.9, 0.65));
    const gold = pack([255, 196, 92]);
    this.flashes.push({ x, y, life: 0.35, color: hsl(hue, 0.9, 0.75) });
    const speed = 150 * s;
    if (pattern === 'ring') {
      const n = 70;
      const tilt = range(rng, 0.35, 1);
      const rot = rng() * TAU;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU;
        const cx = Math.cos(a);
        const cy = Math.sin(a) * tilt;
        const vx = cx * Math.cos(rot) - cy * Math.sin(rot);
        const vy = cx * Math.sin(rot) + cy * Math.cos(rot);
        this.spark(x, y, vx * speed, vy * speed, range(rng, 1.3, 1.7), k % 2 ? main : alt);
      }
    } else if (pattern === 'heart') {
      const n = 90;
      for (let k = 0; k < n; k++) {
        const t = (k / n) * TAU;
        const hx = 16 * Math.sin(t) ** 3;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        this.spark(x, y, (hx / 16) * speed, (hy / 16) * speed, range(rng, 1.4, 1.8), pack(hsl(345, 0.9, 0.66)), 1.6, 0.6);
      }
    } else if (pattern === 'willow') {
      const n = 110;
      for (let k = 0; k < n; k++) {
        const a = rng() * TAU;
        const v = Math.sqrt(rng()) * speed * 0.9;
        this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, range(rng, 2.4, 3.4), gold, 2.4, 1.6);
      }
    } else if (pattern === 'palm') {
      const arms = 7;
      for (let k = 0; k < arms; k++) {
        const a = (k / arms) * TAU + rng() * 0.3;
        for (let j = 0; j < 12; j++) {
          const v = speed * (0.4 + j * 0.06);
          this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v - 20 * s, range(rng, 1.6, 2.2), j % 3 ? main : gold, 1.8, 1.3);
        }
      }
    } else if (pattern === 'crossette') {
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU;
        this.spark(x, y, Math.cos(a) * speed * 0.7, Math.sin(a) * speed * 0.7, range(rng, 0.6, 0.8), alt, 1.2, 1, 1);
      }
    } else {
      // peony: a filled sphere of sparks
      const n = 120;
      for (let k = 0; k < n; k++) {
        const a = rng() * TAU;
        const v = (0.55 + 0.45 * Math.cbrt(rng())) * speed;
        this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, range(rng, 1.1, 1.7), rng() < 0.85 ? main : alt);
      }
    }
  }

  step(dt: number) {
    const g = this.gravity;
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy += g * 1.2 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      // trail sparks
      if (this.rng() < 0.9) this.spark(r.x, r.y, range(this.rng, -10, 10), range(this.rng, 10, 40), range(this.rng, 0.25, 0.5), 0xffd08a, 3, 0.5);
      if (r.vy >= -10 || r.y <= r.ty) {
        this.rockets.splice(i, 1);
        this.burst(r.x, r.y, r.pattern, r.hue);
      }
    }
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        if (this.split[i]) {
          const { x, y } = this;
          const c = this.col[i];
          const xi = x[i];
          const yi = y[i];
          this.kill(i--);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * TAU + 0.4;
            this.spark(xi, yi, Math.cos(a) * 70 * this.scale, Math.sin(a) * 70 * this.scale, range(this.rng, 0.6, 0.9), c);
          }
          continue;
        }
        this.kill(i--);
        continue;
      }
      const d = Math.exp(-this.drag[i] * dt);
      this.vx[i] *= d;
      this.vy[i] = this.vy[i] * d + g * this.grav[i] * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt;
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }
  }

  get active() {
    return this.n > 0 || this.rockets.length > 0;
  }
}
