import { type Rng, createRng, range } from '../core/rng';

interface Branch {
  x: number;
  y: number;
  a: number;
  len: number;
  max: number;
  speed: number;
  depth: number;
  next: number;
  width: number;
}

/** A new line segment of ice, for the renderer to bake into its frost layer. */
export type Segment = [x1: number, y1: number, x2: number, y2: number, width: number];

export interface FrostOptions {
  /** How far frost reaches in from the edges, as a fraction of the smaller side. */
  reach?: number;
  /** Growth speed in units per second. */
  speed?: number;
  /** Size of the density grid cells. */
  cell?: number;
  rng?: Rng;
}

/**
 * Ice crystals creeping in from the edges of a rectangle. Branches fork at
 * ±60° like real hexagonal ice. A coarse density grid stops frost from going
 * opaque and lets it grow back into spots that were wiped clear.
 */
export class Frost {
  w = 0;
  h = 0;
  branches: Branch[] = [];
  grid: Float32Array = new Float32Array(0);
  gw = 0;
  gh = 0;
  reach: number;
  speed: number;
  cell: number;
  rng: Rng;
  private seedClock = 0;

  constructor(w: number, h: number, opts: FrostOptions = {}) {
    this.rng = opts.rng ?? createRng();
    this.reach = opts.reach ?? 0.22;
    this.speed = opts.speed ?? 34;
    this.cell = opts.cell ?? 24;
    this.resize(w, h);
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.gw = Math.ceil(w / this.cell);
    this.gh = Math.ceil(h / this.cell);
    this.grid = new Float32Array(this.gw * this.gh);
    this.branches = [];
  }

  private g(x: number, y: number) {
    const gx = Math.floor(x / this.cell);
    const gy = Math.floor(y / this.cell);
    if (gx < 0 || gy < 0 || gx >= this.gw || gy >= this.gh) return -1;
    return gy * this.gw + gx;
  }

  /** How deep (0..1) a point is relative to the allowed frost band. */
  private depthOf(x: number, y: number) {
    const d = Math.min(x, y, this.w - x, this.h - y);
    return d / (this.reach * Math.min(this.w, this.h));
  }

  private seed() {
    const rng = this.rng;
    const side = Math.floor(rng() * 4);
    const { w, h } = this;
    const t = rng();
    const [x, y, a] =
      side === 0 ? [t * w, 0, Math.PI / 2] : side === 1 ? [w, t * h, Math.PI] : side === 2 ? [t * w, h, -Math.PI / 2] : [0, t * h, 0];
    const gi = this.g(Math.min(x, w - 1), Math.min(y, h - 1));
    if (gi >= 0 && this.grid[gi] > 2.5) return;
    // Corners get more ice, like real windows.
    const corner = Math.min(t, 1 - t) < 0.18 ? 1.6 : 1;
    this.branches.push({
      x,
      y,
      a: a + range(rng, -0.7, 0.7),
      len: 0,
      max: this.reach * Math.min(w, h) * range(rng, 0.35, 1) * corner,
      speed: this.speed * range(rng, 0.6, 1.3),
      depth: 0,
      next: range(rng, 6, 14),
      width: range(rng, 1, 1.8),
    });
  }

  /** Grow; returns new segments to draw. */
  step(dt: number): Segment[] {
    const out: Segment[] = [];
    const rng = this.rng;
    this.seedClock -= dt;
    if (this.seedClock <= 0 && this.branches.length < 220) {
      this.seedClock = 0.05;
      this.seed();
    }
    const born: Branch[] = [];
    for (let i = this.branches.length - 1; i >= 0; i--) {
      const b = this.branches[i];
      const step = b.speed * dt;
      const nx = b.x + Math.cos(b.a) * step;
      const ny = b.y + Math.sin(b.a) * step;
      const gi = this.g(nx, ny);
      if (gi < 0 || b.len >= b.max || this.depthOf(nx, ny) > 1 || this.grid[gi] > 3) {
        this.branches.splice(i, 1);
        continue;
      }
      out.push([b.x, b.y, nx, ny, b.width]);
      this.grid[gi] += step * b.width * 0.004;
      b.x = nx;
      b.y = ny;
      b.len += step;
      b.a += range(rng, -0.06, 0.06);
      b.next -= step;
      if (b.next <= 0 && b.depth < 3) {
        b.next = range(rng, 5, 16) * (1 + b.depth);
        const side = rng() < 0.5 ? -1 : 1;
        const fork = (s: number) => ({
          x: b.x,
          y: b.y,
          a: b.a + (s * Math.PI) / 3,
          len: 0,
          max: (b.max - b.len) * range(rng, 0.25, 0.55),
          speed: b.speed * 0.8,
          depth: b.depth + 1,
          next: range(rng, 4, 10),
          width: b.width * 0.65,
        });
        born.push(fork(side));
        if (rng() < 0.45) born.push(fork(-side));
      }
    }
    for (const b of born) this.branches.push(b);
    return out;
  }

  /** Clear frost density around (x, y) so it can grow back there. */
  wipe(x: number, y: number, radius: number) {
    const c = this.cell;
    for (let gy = Math.floor((y - radius) / c); gy <= (y + radius) / c; gy++) {
      for (let gx = Math.floor((x - radius) / c); gx <= (x + radius) / c; gx++) {
        if (gx < 0 || gy < 0 || gx >= this.gw || gy >= this.gh) continue;
        this.grid[gy * this.gw + gx] *= 0.5;
      }
    }
  }
}
