const SPREAD = [0.1, 0.2, 0.4, 0.2, 0.1];

export interface PileOptions {
  /** Column width in units. Smaller = smoother pile, more work. */
  colW?: number;
  /** Max height difference between neighbouring columns before snow slides. */
  repose?: number;
  /** Max height difference at the two open ends before snow spills off. */
  edgeRepose?: number;
  /** Max pile height. */
  maxDepth?: number;
}

/**
 * Snow resting on one flat surface, as a 1-D heightmap.
 * Coordinates are local: x in [0, width]. The renderer decides where the
 * surface is on screen, so the snow travels with its element on scroll.
 */
export class Pile {
  width = 0;
  colW: number;
  repose: number;
  edgeRepose: number;
  maxDepth: number;
  h: Float32Array = new Float32Array(0);
  /** Snow that slid off each end since the last `takeSpill()`. */
  spillL = 0;
  spillR = 0;
  private flip = false;

  constructor(width: number, opts: PileOptions = {}) {
    this.colW = opts.colW ?? 2;
    this.repose = opts.repose ?? 1.4;
    this.edgeRepose = opts.edgeRepose ?? 3;
    this.maxDepth = opts.maxDepth ?? 30;
    this.resize(width);
  }

  get cols() {
    return this.h.length;
  }

  /** Change the surface width, resampling the snow so a reflow keeps its look. */
  resize(width: number) {
    const cols = Math.max(1, Math.round(width / this.colW));
    this.width = width;
    if (cols === this.h.length) return;
    const old = this.h;
    const next = new Float32Array(cols);
    if (old.length) {
      for (let i = 0; i < cols; i++) next[i] = old[Math.min(old.length - 1, Math.floor((i / cols) * old.length))];
    }
    this.h = next;
  }

  col(x: number) {
    return Math.floor((x / this.width) * this.h.length);
  }

  heightAt(x: number): number {
    const c = this.col(x);
    return c >= 0 && c < this.h.length ? this.h[c] : 0;
  }

  /** Add `amount` of snow at x, spread over five columns. Returns false if x is off the surface. */
  deposit(x: number, amount: number): boolean {
    const c = this.col(x);
    const n = this.h.length;
    if (c < 0 || c >= n) return false;
    for (let k = -2; k <= 2; k++) {
      const j = Math.min(n - 1, Math.max(0, c + k));
      this.add(j, amount * SPREAD[k + 2]);
    }
    return true;
  }

  private add(c: number, a: number) {
    this.h[c] = Math.min(this.maxDepth, this.h[c] + a);
  }

  /** Let snow slide until slopes respect the angle of repose. Conserves mass (minus spill). */
  relax(iterations = 2) {
    const h = this.h;
    const n = h.length;
    const rep = this.repose;
    for (let it = 0; it < iterations; it++) {
      this.flip = !this.flip;
      for (let k = 0; k < n - 1; k++) {
        const i = this.flip ? k : n - 2 - k;
        const d = h[i] - h[i + 1];
        if (d > rep) {
          const m = (d - rep) * 0.5;
          h[i] -= m;
          h[i + 1] += m;
        } else if (-d > rep) {
          const m = (-d - rep) * 0.5;
          h[i + 1] -= m;
          h[i] += m;
        }
      }
      const er = this.edgeRepose;
      if (h[0] > er) {
        const m = (h[0] - er) * 0.5;
        h[0] -= m;
        this.spillL += m;
      }
      if (h[n - 1] > er) {
        const m = (h[n - 1] - er) * 0.5;
        h[n - 1] -= m;
        this.spillR += m;
      }
    }
  }

  /** Melt snow around x (a warm cursor). Returns the amount removed. */
  melt(x: number, radius: number, rate: number): number {
    const n = this.h.length;
    const c0 = Math.max(0, this.col(x - radius));
    const c1 = Math.min(n - 1, this.col(x + radius));
    let removed = 0;
    for (let c = c0; c <= c1; c++) {
      const cx = ((c + 0.5) / n) * this.width;
      const f = 1 - Math.abs(cx - x) / radius;
      if (f <= 0) continue;
      const m = Math.min(this.h[c], rate * f * f);
      this.h[c] -= m;
      removed += m;
    }
    return removed;
  }

  /** Remove all snow; returns a [x, height] list so the caller can turn it into flakes. */
  shake(): [number, number][] {
    const out: [number, number][] = [];
    const n = this.h.length;
    for (let c = 0; c < n; c++) {
      if (this.h[c] > 0.2) out.push([((c + 0.5) / n) * this.width, this.h[c]]);
      this.h[c] = 0;
    }
    return out;
  }

  takeSpill(): [number, number] {
    const s: [number, number] = [this.spillL, this.spillR];
    this.spillL = this.spillR = 0;
    return s;
  }

  mass(): number {
    let m = 0;
    for (let c = 0; c < this.h.length; c++) m += this.h[c];
    return m;
  }

  maxSlope(): number {
    let s = 0;
    for (let c = 0; c < this.h.length - 1; c++) s = Math.max(s, Math.abs(this.h[c] - this.h[c + 1]));
    return s;
  }
}
