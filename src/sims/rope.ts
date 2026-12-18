/**
 * Verlet rope with pinned points, used for string lights.
 * Hang it between pins; it sags into a catenary and swings when pushed.
 */
export class Rope {
  n: number;
  x: Float32Array;
  y: Float32Array;
  px: Float32Array;
  py: Float32Array;
  pinned: Uint8Array;
  seg: number;
  gravity: number;
  damping: number;

  constructor(n: number, seg: number, gravity = 900, damping = 0.985) {
    this.n = n;
    this.seg = seg;
    this.gravity = gravity;
    this.damping = damping;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pinned = new Uint8Array(n);
  }

  /**
   * Lay the rope along a horizontal edge from x0 to x1 at height y, pinned every
   * `span` units, with `slack` extra length per swag (0.08 = 8%).
   */
  static hang(x0: number, x1: number, y: number, span: number, slack = 0.08, perSwag = 12): Rope {
    const swags = Math.max(1, Math.round((x1 - x0) / span));
    const n = swags * perSwag + 1;
    const step = (x1 - x0) / (n - 1);
    const rope = new Rope(n, step * (1 + slack));
    for (let i = 0; i < n; i++) {
      rope.x[i] = rope.px[i] = x0 + i * step;
      rope.y[i] = rope.py[i] = y;
      if (i % perSwag === 0) rope.pinned[i] = 1;
    }
    return rope;
  }

  /** Move all pins by (dx, dy), e.g. when the element they hang from scrolls. */
  translate(dx: number, dy: number) {
    if (!dx && !dy) return;
    for (let i = 0; i < this.n; i++) {
      this.x[i] += dx;
      this.y[i] += dy;
      this.px[i] += dx;
      this.py[i] += dy;
    }
  }

  push(x: number, y: number, radius: number, ix: number, iy: number) {
    const r2 = radius * radius;
    for (let i = 0; i < this.n; i++) {
      if (this.pinned[i]) continue;
      const dx = this.x[i] - x;
      const dy = this.y[i] - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2) {
        const f = 1 - d2 / r2;
        this.px[i] -= ix * f;
        this.py[i] -= iy * f;
      }
    }
  }

  step(dt: number, wind = 0, iterations = 6) {
    const { x, y, px, py, pinned, n } = this;
    const g = this.gravity * dt * dt;
    const w = wind * dt * dt;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const vx = (x[i] - px[i]) * this.damping;
      const vy = (y[i] - py[i]) * this.damping;
      px[i] = x[i];
      py[i] = y[i];
      x[i] += vx + w;
      y[i] += vy + g;
    }
    for (let it = 0; it < iterations; it++) {
      for (let i = 0; i < n - 1; i++) {
        const dx = x[i + 1] - x[i];
        const dy = y[i + 1] - y[i];
        const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        if (d <= this.seg) continue; // a rope only resists stretching
        const diff = (d - this.seg) / d;
        const a = pinned[i] ? 0 : pinned[i + 1] ? 1 : 0.5;
        const b = pinned[i + 1] ? 0 : pinned[i] ? 1 : 0.5;
        x[i] += dx * diff * a;
        y[i] += dy * diff * a;
        x[i + 1] -= dx * diff * b;
        y[i + 1] -= dy * diff * b;
      }
    }
  }
}
