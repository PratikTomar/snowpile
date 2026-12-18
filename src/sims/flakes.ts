import { type Rng, createRng } from '../core/rng';

export interface FlakesOptions {
  capacity?: number;
  /** Fall speed of the nearest layer, in units per second. */
  speed?: number;
  /** Horizontal sway amplitude, in units per second. */
  sway?: number;
  /** Flake radius range for the nearest layer. */
  minSize?: number;
  maxSize?: number;
  rng?: Rng;
}

/**
 * Pooled struct-of-arrays snowflakes. Renderer agnostic: units are whatever the
 * caller uses (CSS px on the web, half-block pixels in the terminal).
 * `z` is depth in [0, 1]: 0 = far (small, slow, dim), 1 = near.
 */
export class Flakes {
  readonly cap: number;
  n = 0;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  r: Float32Array;
  z: Float32Array;
  ph: Float32Array;
  rot: Float32Array;
  /** Seconds this flake ignores surfaces (used for snow spilled off a pile). */
  ghost: Float32Array;
  speed: number;
  sway: number;
  minSize: number;
  maxSize: number;
  rng: Rng;
  time = 0;

  constructor(opts: FlakesOptions = {}) {
    const cap = (this.cap = opts.capacity ?? 1200);
    this.x = new Float32Array(cap);
    this.y = new Float32Array(cap);
    this.vx = new Float32Array(cap);
    this.vy = new Float32Array(cap);
    this.r = new Float32Array(cap);
    this.z = new Float32Array(cap);
    this.ph = new Float32Array(cap);
    this.rot = new Float32Array(cap);
    this.ghost = new Float32Array(cap);
    this.speed = opts.speed ?? 70;
    this.sway = opts.sway ?? 18;
    this.minSize = opts.minSize ?? 1;
    this.maxSize = opts.maxSize ?? 3.6;
    this.rng = opts.rng ?? createRng();
  }

  /** Spawn one flake; returns its index or -1 when the pool is full. */
  spawn(x: number, y: number, z = this.rng(), vx = 0, vy?: number): number {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
    const rng = this.rng;
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = z;
    this.r[i] = (this.minSize + rng() * (this.maxSize - this.minSize)) * (0.35 + 0.65 * z);
    this.vx[i] = vx;
    this.vy[i] = vy ?? this.terminal(i);
    this.ph[i] = rng() * 6.283;
    this.rot[i] = rng() * 6.283;
    this.ghost[i] = 0;
    return i;
  }

  /** Terminal fall velocity for flake i: near flakes fall faster, big flakes drift. */
  terminal(i: number) {
    return this.speed * (0.3 + 0.7 * this.z[i]) * (0.85 + 0.3 * Math.sin(this.ph[i] * 3.1));
  }

  kill(i: number) {
    const j = --this.n;
    if (i === j) return;
    this.x[i] = this.x[j];
    this.y[i] = this.y[j];
    this.vx[i] = this.vx[j];
    this.vy[i] = this.vy[j];
    this.r[i] = this.r[j];
    this.z[i] = this.z[j];
    this.ph[i] = this.ph[j];
    this.rot[i] = this.rot[j];
    this.ghost[i] = this.ghost[j];
  }

  /** Push flakes near (x, y) with a velocity impulse (cursor gusts, explosions). */
  gust(x: number, y: number, radius: number, ix: number, iy: number) {
    const r2 = radius * radius;
    for (let i = 0; i < this.n; i++) {
      const dx = this.x[i] - x;
      const dy = this.y[i] - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2) {
        const f = (1 - d2 / r2) * (0.4 + 0.6 * this.z[i]);
        this.vx[i] += ix * f;
        this.vy[i] += iy * f;
      }
    }
  }

  /**
   * Integrate one step. `land(i, prevY)` is called for each flake after it moves;
   * return true to remove it (it landed somewhere). Flakes leaving the area are
   * removed; wrap horizontally so wind never empties the screen.
   */
  step(dt: number, w: number, h: number, wind: number, land?: (i: number, prevY: number) => boolean) {
    this.time += dt;
    const t = this.time;
    const sway = this.sway;
    const k = Math.min(1, dt * 1.6); // velocity relaxation toward terminal + wind
    for (let i = 0; i < this.n; i++) {
      const z = this.z[i];
      const target = wind * (0.4 + 0.6 * z);
      this.vx[i] += (target - this.vx[i]) * k;
      this.vy[i] += (this.terminal(i) - this.vy[i]) * k;
      const prevY = this.y[i];
      this.x[i] += (this.vx[i] + Math.sin(t * 1.3 + this.ph[i]) * sway * (0.4 + 0.6 * z)) * dt;
      this.y[i] += this.vy[i] * dt;
      this.rot[i] += dt * (0.4 + z) * (this.ph[i] > 3.14 ? 1 : -1);
      if (this.ghost[i] > 0) this.ghost[i] -= dt;
      if (this.y[i] > h + 8 || this.y[i] < -h) {
        this.kill(i--);
        continue;
      }
      if (this.x[i] < -10) this.x[i] += w + 20;
      else if (this.x[i] > w + 10) this.x[i] -= w + 20;
      if (land && this.ghost[i] <= 0 && land(i, prevY)) this.kill(i--);
    }
  }
}
