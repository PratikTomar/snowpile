import { type Rng, createRng, range } from '../core/rng';

export interface Icicle {
  /** Local x along the edge, 0..width. */
  x: number;
  len: number;
  max: number;
  w: number;
  rate: number;
  drip: number;
  /** Seconds until it regrows after snapping. */
  wait: number;
}

export interface Falling {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  w: number;
  a: number;
  va: number;
}

export interface Drop {
  x: number;
  y: number;
  vy: number;
}

export interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface IciclesOptions {
  /** Average spacing between icicles. */
  spacing?: number;
  maxLength?: number;
  /** Seconds for a typical icicle to reach full length. */
  growTime?: number;
  gravity?: number;
  rng?: Rng;
}

/**
 * Icicles hanging under one edge. Hanging icicles are in local edge space
 * (x along the edge, y down from it). Falling bits are in world space and the
 * caller supplies the edge origin each step.
 */
export class Icicles {
  list: Icicle[] = [];
  falling: Falling[] = [];
  drops: Drop[] = [];
  shards: Shard[] = [];
  width = 0;
  opts: Required<Omit<IciclesOptions, 'rng'>>;
  rng: Rng;

  constructor(width: number, opts: IciclesOptions = {}) {
    this.rng = opts.rng ?? createRng();
    this.opts = {
      spacing: opts.spacing ?? 26,
      maxLength: opts.maxLength ?? 46,
      growTime: opts.growTime ?? 40,
      gravity: opts.gravity ?? 900,
    };
    this.resize(width);
  }

  resize(width: number) {
    if (Math.abs(width - this.width) < 1) return;
    const rng = this.rng;
    const keep = this.list.filter((i) => i.x < width - 4);
    this.width = width;
    const sp = this.opts.spacing;
    let x = keep.length ? keep[keep.length - 1].x + sp * range(rng, 0.6, 1.4) : range(rng, 4, sp);
    while (x < width - 4) {
      keep.push(this.make(x));
      x += sp * range(rng, 0.45, 1.5);
    }
    this.list = keep;
  }

  private make(x: number): Icicle {
    const rng = this.rng;
    const big = rng() < 0.25;
    const max = this.opts.maxLength * (big ? range(rng, 0.8, 1) : range(rng, 0.15, 0.6));
    return {
      x,
      len: 0,
      max,
      w: Math.max(2, max * range(rng, 0.13, 0.2)),
      rate: max / (this.opts.growTime * range(rng, 0.5, 1.5)),
      drip: range(rng, 1, 6),
      wait: range(rng, 0, 6),
    };
  }

  /** Advance. (ox, oy) is the edge's world-space left-bottom; floor is where debris dies. */
  step(dt: number, ox: number, oy: number, floor: number) {
    const g = this.opts.gravity;
    const rng = this.rng;
    for (const ic of this.list) {
      if (ic.wait > 0) {
        ic.wait -= dt;
        continue;
      }
      if (ic.len < ic.max) ic.len = Math.min(ic.max, ic.len + ic.rate * dt);
      ic.drip -= dt;
      if (ic.drip <= 0 && ic.len > 6) {
        ic.drip = range(rng, 2, 9);
        this.drops.push({ x: ox + ic.x, y: oy + ic.len, vy: 0 });
      }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.vy += g * dt;
      d.y += d.vy * dt;
      if (d.y > floor) this.drops.splice(i, 1);
    }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.vy += g * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a += f.va * dt;
      if (f.y > floor) {
        this.shatter(f.x, floor, f.len);
        this.falling.splice(i, 1);
      }
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.vy += g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.shards.splice(i, 1);
    }
  }

  private shatter(x: number, y: number, len: number) {
    const rng = this.rng;
    const n = Math.min(14, 3 + Math.floor(len / 4));
    for (let k = 0; k < n; k++) {
      this.shards.push({ x, y, vx: range(rng, -160, 160), vy: range(rng, -260, -60), life: range(rng, 0.4, 0.9) });
    }
  }

  /** Snap icicles within `radius` of world x. Returns how many fell. */
  snap(wx: number, ox: number, oy: number, radius = 40): number {
    let n = 0;
    for (const ic of this.list) {
      if (ic.wait > 0 || ic.len < 3 || Math.abs(ox + ic.x - wx) > radius) continue;
      this.falling.push({
        x: ox + ic.x,
        y: oy,
        vx: range(this.rng, -20, 20),
        vy: range(this.rng, -40, 0),
        len: ic.len,
        w: ic.w,
        a: 0,
        va: range(this.rng, -3, 3),
      });
      Object.assign(ic, this.make(ic.x), { wait: range(this.rng, 3, 10) });
      n++;
    }
    return n;
  }
}
