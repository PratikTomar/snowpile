import { type Rng, createRng, range } from '../core/rng';

/** Curtains of northern lights as sums of slow sines. No DOM. */
export class Aurora {
  t = 0;
  private waves: { f: number; s: number; p: number; a: number }[][] = [];

  constructor(
    readonly bands = 3,
    rng: Rng = createRng(),
  ) {
    for (let b = 0; b < bands; b++)
      this.waves.push(
        [1.1, 2.3, 4.7, 17, 31].map((f, i) => ({ f: f * range(rng, 0.8, 1.2), s: range(rng, 0.05, 0.16) * (i + 1), p: range(rng, 0, 6.28), a: 1 / (i + 1) })),
      );
  }

  step(dt: number) {
    this.t += dt;
  }

  /** The curtain of band `b` at `x` (0..1): hem height, ray length and brightness, all 0..1. */
  at(b: number, x: number): { y: number; len: number; a: number } {
    const w = this.waves[b];
    const v = (i: number) => Math.sin(x * w[i].f * 6.28 + this.t * w[i].s + w[i].p);
    const sway = (v(0) + v(1) * 0.5 + v(2) * 0.2) / 1.7;
    const rays = 0.5 + 0.5 * v(3) * v(4);
    const drift = 0.5 + 0.5 * v(1);
    const edge = Math.min(1, x * 5, (1 - x) * 5);
    return {
      y: 0.5 + 0.12 * (b - (this.bands - 1) / 2) + sway * 0.22,
      len: 0.28 + 0.2 * drift + 0.12 * rays,
      a: Math.max(0, edge) * (0.25 + 0.75 * drift) * (0.55 + 0.45 * rays),
    };
  }
}
