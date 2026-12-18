/**
 * Terminal scenes. Pure: they only touch a PixelBuffer, so the same code runs
 * in a real terminal (cli.ts) and in the browser preview on the website.
 */
import { fitText } from '../core/font';
import { hsl } from '../core/math';
import { type Rng, createRng, range } from '../core/rng';
import { formatRemaining, nextNewYear, timeUntil } from '../sims/countdown';
import { FIRE_PALETTE, Fire } from '../sims/fire';
import { Fireworks } from '../sims/fireworks';
import { Flakes } from '../sims/flakes';
import { Rope } from '../sims/rope';
import { type Color, PixelBuffer, mix, rgb } from './buffer';

export type Key = 'left' | 'right' | 'up' | 'down' | 'space' | 'f' | 'enter';

export interface Scene {
  step(dt: number): void;
  draw(buf: PixelBuffer): void;
  key?(k: Key): void;
  resize(w: number, h: number): void;
  /** Hint line shown at the bottom. */
  hint: string;
}

export interface SceneOptions {
  text?: string;
  seed?: number;
  /** Countdown target (ISO string or ms). */
  to?: string | number;
  /** Countdown: start 10 seconds before midnight. */
  demo?: boolean;
  trees?: boolean;
}

const SKY_TOP = rgb(6, 9, 22);
const SKY_BOT = rgb(26, 38, 72);
const SNOW = rgb(244, 248, 255);
const SNOW_SHADE = rgb(200, 214, 236);

function sky(buf: PixelBuffer, top = SKY_TOP, bot = SKY_BOT) {
  for (let y = 0; y < buf.h; y++) {
    const c = mix(top, bot, y / buf.h);
    buf.data.fill(c, y * buf.w, (y + 1) * buf.w);
  }
  buf.labels.length = 0;
}

const EMPTY = 0;
const TEXT = 1;
const TREE = 2;
const TRUNK = 3;
const SNOWED = 4;
const GROUND = 5;

/** Falling snow that settles grain by grain on text, trees and the ground. */
export class SnowScene implements Scene {
  hint = '←/→ wind · space shake · q quit';
  w = 0;
  h = 0;
  grid = new Uint8Array(0);
  flakes: Flakes;
  rng: Rng;
  wind = 0;
  text: string;
  trees: boolean;
  stars: [number, number, number][] = [];
  textBox = { x: 0, y: 0, w: 0, h: 0 };
  private t = 0;

  constructor(w: number, h: number, opts: SceneOptions = {}) {
    this.rng = createRng(opts.seed ?? 2026);
    this.text = opts.text ?? '';
    this.trees = opts.trees ?? true;
    this.flakes = new Flakes({ capacity: 3000, rng: this.rng, speed: 14, sway: 3, minSize: 1, maxSize: 1 });
    this.resize(w, h);
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.grid = new Uint8Array(w * h);
    const rng = this.rng;
    this.flakes.speed = Math.max(8, h * 0.22);
    this.flakes.n = 0;
    for (let i = 0; i < this.target(); i++) this.flakes.spawn(rng() * w, rng() * h);
    this.stars = Array.from({ length: Math.floor((w * h) / 140) }, () => [Math.floor(rng() * w), Math.floor(rng() * h * 0.6), rng() * 6]);
    for (let x = 0; x < w; x++) this.grid[(h - 1) * w + x] = GROUND;
    if (this.trees) this.plantTrees();
    this.setText(this.text);
  }

  private target() {
    return Math.min(this.flakes.cap, Math.floor(this.w * this.h * 0.04));
  }

  private plantTrees() {
    const { w, h, grid, rng } = this;
    let x = Math.floor(range(rng, 0, 10));
    while (x < w) {
      const th = Math.floor(range(rng, h * 0.12, h * 0.3));
      const base = h - 2;
      for (let dy = 0; dy < 3; dy++) grid[(base - dy) * w + x] = TRUNK;
      // stepped pine silhouette
      for (let k = 0; k < th; k++) {
        const y = base - 3 - k;
        const tier = k % Math.max(3, Math.floor(th / 3));
        const half = Math.floor((th - k) * 0.42 + (tier === 0 ? 1 : 0));
        for (let dx = -half; dx <= half; dx++) {
          const xx = x + dx;
          if (xx >= 0 && xx < w && y >= 0) grid[y * w + xx] = TREE;
        }
      }
      x += Math.floor(range(rng, 8, 22));
    }
  }

  /** Change the text; snow on letters that disappear will fall. */
  setText(text: string) {
    this.text = text;
    const { w, h, grid } = this;
    for (let i = 0; i < grid.length; i++) if (grid[i] === TEXT) grid[i] = EMPTY;
    if (!text) return;
    const bmp = fitText(text, w - 4, Math.floor(h * 0.5), 4);
    const ox = Math.floor((w - bmp.w) / 2);
    const oy = Math.max(2, Math.floor(h * 0.3 - bmp.h / 2));
    this.textBox = { x: ox, y: oy, w: bmp.w, h: bmp.h };
    for (let y = 0; y < bmp.h; y++)
      for (let x = 0; x < bmp.w; x++) {
        if (!bmp.bits[y * bmp.w + x]) continue;
        const i = (oy + y) * w + ox + x;
        if (i >= 0 && i < grid.length) grid[i] = TEXT;
      }
  }

  key(k: Key) {
    if (k === 'left') this.wind = Math.max(-30, this.wind - 6);
    if (k === 'right') this.wind = Math.min(30, this.wind + 6);
    if (k === 'space') this.shake();
  }

  /** Knock the snow off the text and trees. */
  shake() {
    const { w, h, grid } = this;
    for (let y = 0; y < h - 6; y++)
      for (let x = 0; x < w; x++) {
        if (grid[y * w + x] !== SNOWED) continue;
        grid[y * w + x] = EMPTY;
        const i = this.flakes.spawn(x, y, 0.9, range(this.rng, -8, 8), -range(this.rng, 4, 16));
        if (i >= 0) this.flakes.ghost[i] = 0.4;
      }
  }

  step(dt: number) {
    this.t += dt;
    const { w, h, grid, flakes, rng } = this;
    const want = this.target();
    let spawn = want * (flakes.speed * 0.7 / h) * dt;
    while (spawn > 0 && flakes.n < want) {
      if (rng() < spawn) flakes.spawn(rng() * w, -1);
      spawn--;
    }
    flakes.step(dt, w, h, this.wind, (i) => {
      if (flakes.z[i] < 0.45) return false;
      const x = Math.floor(flakes.x[i]);
      let y = Math.floor(flakes.y[i]);
      if (x < 0 || x >= w || y < 0) return false;
      if (y >= h - 1 || grid[(y + 1) * w + x] !== EMPTY || grid[y * w + x] !== EMPTY) {
        while (y > 0 && grid[y * w + x] !== EMPTY) y--;
        grid[y * w + x] = SNOWED;
        return true;
      }
      return false;
    });
    // Settle grains bottom-up: fall into gaps, slide off steep piles.
    for (let y = h - 2; y >= 0; y--) {
      const dir = rng() < 0.5 ? 1 : -1;
      for (let k = 0; k < w; k++) {
        const x = dir > 0 ? k : w - 1 - k;
        const i = y * w + x;
        if (grid[i] !== SNOWED) continue;
        const below = i + w;
        if (grid[below] === EMPTY) {
          grid[i] = EMPTY;
          grid[below] = SNOWED;
          continue;
        }
        if (y > 0 && grid[i - w] === SNOWED && rng() < 0.35) {
          const s = rng() < 0.5 ? -1 : 1;
          for (const d of [s, -s]) {
            const xx = x + d;
            if (xx < 0 || xx >= w) continue;
            if (grid[y * w + xx] === EMPTY && grid[below + d] === EMPTY) {
              grid[i] = EMPTY;
              grid[below + d] = SNOWED;
              break;
            }
          }
        }
      }
    }
    // Melt the ground layer slowly so the screen never fills.
    let groundSnow = 0;
    for (let x = 0; x < w; x++) if (grid[(h - 2) * w + x] === SNOWED) groundSnow++;
    if (groundSnow > w * 0.5) {
      for (let k = 0; k < Math.ceil(w * dt * 0.6); k++) {
        const x = Math.floor(rng() * w);
        for (let y = h - 2; y > h * 0.6; y--) {
          if (grid[y * w + x] === SNOWED && (grid[(y - 1) * w + x] !== SNOWED || y < h - 8)) {
            if (y > h - 8) {
              // pull the column down by one
              let top = y;
              while (top > 0 && grid[(top - 1) * w + x] === SNOWED) top--;
              grid[top * w + x] = EMPTY;
            }
            break;
          }
        }
      }
    }
  }

  draw(buf: PixelBuffer) {
    sky(buf);
    const { w, h, grid, flakes } = this;
    for (const [x, y, ph] of this.stars) {
      const tw = 0.3 + 0.7 * Math.max(0, Math.sin(this.t * 1.7 + ph));
      buf.blend(x, y, rgb(255, 255, 230), tw * 0.8);
    }
    // far flakes behind everything
    for (let i = 0; i < flakes.n; i++) if (flakes.z[i] < 0.45) buf.blend(flakes.x[i], flakes.y[i], SNOW, 0.25 + flakes.z[i]);
    const tb = this.textBox;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = grid[y * w + x];
        if (v === EMPTY) continue;
        let c: Color;
        if (v === TEXT) {
          const t = tb.h ? (y - tb.y) / tb.h : 0;
          c = mix(rgb(255, 92, 92), rgb(255, 205, 105), t);
        } else if (v === TREE) c = mix(rgb(18, 74, 46), rgb(10, 44, 30), (x * 7 + y * 3) % 5 === 0 ? 0.8 : 0);
        else if (v === TRUNK) c = rgb(70, 42, 26);
        else if (v === GROUND) c = SNOW_SHADE;
        else c = y > 0 && grid[(y - 1) * w + x] === SNOWED ? SNOW_SHADE : SNOW;
        buf.data[y * w + x] = c;
      }
    }
    for (let i = 0; i < flakes.n; i++) if (flakes.z[i] >= 0.45) buf.blend(flakes.x[i], flakes.y[i], SNOW, 0.6 + 0.4 * flakes.z[i]);
  }
}

/** Rockets over a little skyline, with light trails. */
export class FireworksLayer {
  fw: Fireworks;
  auto = 1.1;
  private acc = 0;
  w = 0;
  h = 0;

  constructor(w: number, h: number, seed?: number) {
    this.fw = new Fireworks({ rng: createRng(seed ?? 7), capacity: 4000 });
    this.resize(w, h);
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const s = Math.max(0.15, h / 210);
    this.fw.scale = s;
    this.fw.gravity = 160 * s;
  }

  launch() {
    const { w, h, fw } = this;
    fw.launch(w * (0.1 + fw.rng() * 0.8), h, h * (0.12 + fw.rng() * 0.3));
  }

  step(dt: number) {
    this.acc += this.auto * dt;
    while (this.acc >= 1) {
      this.acc--;
      this.launch();
    }
    this.fw.step(dt);
  }

  draw(buf: PixelBuffer) {
    const { fw } = this;
    buf.fade(0.55);
    for (const f of fw.flashes) {
      const r = Math.max(4, 40 * fw.scale);
      const a = f.life / 0.35;
      for (let dy = -r; dy <= r; dy += 1)
        for (let dx = -r; dx <= r; dx += 1) {
          const d = Math.hypot(dx, dy * 1) / r;
          if (d < 1) buf.glow(f.x + dx, f.y + dy, rgb(f.color[0], f.color[1], f.color[2]), 0.025 * a * (1 - d));
        }
    }
    for (let i = 0; i < fw.n; i++) {
      const a = fw.life[i] / fw.max[i];
      buf.glow(fw.x[i], fw.y[i], fw.col[i], 0.5 + 0.6 * a);
    }
    for (const r of fw.rockets) buf.glow(r.x, r.y, rgb(255, 230, 190), 1);
    buf.composite();
  }
}

export class FireworksScene implements Scene {
  hint = 'space/f launch · q quit';
  layer: FireworksLayer;
  skyline: number[] = [];
  windows: [number, number][] = [];
  rng: Rng;
  constructor(w: number, h: number, opts: SceneOptions = {}) {
    this.rng = createRng(opts.seed ?? 31);
    this.layer = new FireworksLayer(w, h, opts.seed);
    this.resize(w, h);
  }
  resize(w: number, h: number) {
    this.layer.resize(w, h);
    const rng = this.rng;
    this.skyline = [];
    this.windows = [];
    let x = 0;
    while (x < w) {
      const bw = Math.floor(range(rng, 4, 11));
      const bh = Math.floor(range(rng, h * 0.06, h * 0.22));
      for (let k = 0; k < bw && x + k < w; k++) this.skyline[x + k] = bh;
      for (let yy = 2; yy < bh - 1; yy += 2) for (let xx = 1; xx < bw - 1; xx += 2) if (rng() < 0.3) this.windows.push([x + xx, h - bh + yy]);
      x += bw + (rng() < 0.3 ? 1 : 0);
    }
  }
  key(k: Key) {
    if (k === 'space' || k === 'f' || k === 'enter') for (let i = 0; i < 3; i++) this.layer.launch();
  }
  step(dt: number) {
    this.layer.step(dt);
  }
  draw(buf: PixelBuffer) {
    sky(buf, rgb(3, 4, 12), rgb(16, 18, 40));
    this.layer.draw(buf);
    const { w, h } = buf;
    for (let x = 0; x < w; x++) for (let y = h - (this.skyline[x] ?? 0); y < h; y++) buf.set(x, y, rgb(8, 9, 16));
    for (const [x, y] of this.windows) buf.set(x, y, rgb(255, 205, 120));
  }
}

/** A crackling pixel fireplace. */
export class FireScene implements Scene {
  hint = '←/→ draft · space stoke · q quit';
  fire: Fire;
  t = 0;
  w = 0;
  h = 0;
  constructor(w: number, h: number, opts: SceneOptions = {}) {
    this.fire = new Fire(w, h, { rng: createRng(opts.seed ?? 11), height: 0.62 });
    this.resize(w, h);
  }
  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.fire.resize(w, h - 3);
  }
  key(k: Key) {
    if (k === 'left') this.fire.wind = Math.max(-0.6, this.fire.wind - 0.15);
    if (k === 'right') this.fire.wind = Math.min(0.6, this.fire.wind + 0.15);
    if (k === 'space' || k === 'f') {
      this.fire.stoke(this.w / 2, this.w / 2, 0.8);
      this.fire.burst(this.w / 2, this.h * 0.6, 40);
    }
  }
  private acc = 0;
  step(dt: number) {
    this.t += dt;
    this.acc += dt;
    while (this.acc > 1 / 30) {
      this.acc -= 1 / 30;
      this.fire.step(1 / 30);
    }
  }
  draw(buf: PixelBuffer) {
    const { w, h } = buf;
    const flick = 0.85 + 0.15 * Math.sin(this.t * 9) * Math.sin(this.t * 4.7);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - w / 2) / (w * 0.6);
        const dy = (h - y) / (h * 1.1);
        const glow = Math.max(0, 1 - Math.hypot(dx, dy)) * flick;
        buf.data[y * w + x] = rgb(10 + 70 * glow, 5 + 26 * glow, 4 + 8 * glow);
      }
    }
    buf.labels.length = 0;
    const f = this.fire;
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const k = f.heat[y * f.w + x];
        if (!k) continue;
        const p = k * 4;
        buf.blend(x, y, rgb(FIRE_PALETTE[p], FIRE_PALETTE[p + 1], FIRE_PALETTE[p + 2]), FIRE_PALETTE[p + 3] / 255);
      }
    for (const e of f.embers) buf.blend(e.x, e.y, rgb(255, 170, 70), Math.max(0, e.life / e.max));
    // logs
    for (let y = h - 4; y < h; y++)
      for (let x = Math.floor(w * 0.2); x < w * 0.8; x++) {
        const log = (x + y * 3) % 23 < 21;
        buf.set(x, y, log ? (y === h - 4 ? rgb(92, 56, 32) : rgb(58, 34, 20)) : rgb(196, 102, 46));
      }
  }
}

/** String lights swaying along the top, over the snow scene. */
export class LightsScene implements Scene {
  hint = '←/→ wind · space shake · q quit';
  snow: SnowScene;
  rope!: Rope;
  t = 0;
  colors = [rgb(255, 77, 77), rgb(255, 210, 63), rgb(61, 220, 132), rgb(77, 163, 255), rgb(255, 122, 217)];
  constructor(w: number, h: number, opts: SceneOptions = {}) {
    this.snow = new SnowScene(w, h, { ...opts, text: opts.text ?? 'Happy Holidays' });
    this.resize(w, h);
  }
  resize(w: number, h: number) {
    this.snow.resize(w, h);
    this.rope = Rope.hang(-1, w + 1, 0, Math.max(16, w / 5), 0.12, 10);
    this.rope.gravity = 60;
  }
  key(k: Key) {
    this.snow.key(k);
    if (k === 'space') for (let i = 0; i < this.rope.n; i++) this.rope.py[i] -= 1.5;
  }
  step(dt: number) {
    this.t += dt;
    this.snow.step(dt);
    this.rope.step(dt, Math.sin(this.t * 0.8) * 4 + this.snow.wind * 0.3);
  }
  draw(buf: PixelBuffer) {
    this.snow.draw(buf);
    const { x, y, n, pinned } = this.rope;
    for (let i = 0; i < n - 1; i++) {
      const steps = Math.ceil(Math.hypot(x[i + 1] - x[i], y[i + 1] - y[i]));
      for (let s = 0; s <= steps; s++) buf.set(x[i] + ((x[i + 1] - x[i]) * s) / steps, y[i] + ((y[i + 1] - y[i]) * s) / steps, rgb(30, 52, 38));
    }
    buf.fade(0);
    let b = 0;
    for (let i = 1; i < n - 1; i++) {
      if (pinned[i] || i % 2) continue;
      const c = this.colors[b % this.colors.length];
      const lvl = 0.5 + 0.5 * Math.sin(this.t * (1.4 + (b % 4) * 0.5) + b * 1.7);
      b++;
      const bx = Math.round(x[i]);
      const by = Math.round(y[i]) + 1;
      buf.set(bx, by, mix(c, rgb(255, 255, 255), 0.2 * lvl));
      for (let dy = -3; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const d = Math.hypot(dx, dy) / 4.5;
          if (d < 1 && (dx || dy)) buf.glow(bx + dx, by + dy, c, 0.35 * lvl * (1 - d) ** 2);
        }
    }
    buf.composite();
  }
}

/** Big snowy countdown digits, then fireworks at midnight. */
export class CountdownScene implements Scene {
  hint = 'space shake · f fireworks · q quit';
  snow: SnowScene;
  fw: FireworksLayer;
  target: number;
  year: number;
  done = false;
  private shown = '';
  /** Scene clock: wall time at start plus simulated time, so snapshots work. */
  private start = Date.now();
  private elapsed = 0;
  constructor(w: number, h: number, opts: SceneOptions = {}) {
    const ny = nextNewYear();
    this.target = opts.demo ? this.start + 10_500 : opts.to !== undefined ? new Date(opts.to).getTime() : ny.getTime();
    this.year = opts.demo || opts.to === undefined ? ny.getFullYear() : new Date(this.target).getFullYear();
    this.snow = new SnowScene(w, h, { ...opts, text: '' });
    this.fw = new FireworksLayer(w, h, opts.seed);
    this.fw.auto = 0;
  }
  resize(w: number, h: number) {
    this.snow.resize(w, h);
    this.fw.resize(w, h);
    this.shown = '';
  }
  key(k: Key) {
    this.snow.key(k);
    if (k === 'f' || k === 'enter') for (let i = 0; i < 3; i++) this.fw.launch();
  }
  step(dt: number) {
    this.elapsed += dt;
    const r = timeUntil(this.target, this.start + this.elapsed * 1000);
    let text: string;
    if (r.total <= 0) {
      if (!this.done) {
        this.done = true;
        this.fw.auto = 2.2;
        for (let i = 0; i < 4; i++) this.fw.launch();
      }
      text = `HAPPY ${this.year}!`;
    } else text = formatRemaining(r).replace('d', 'D');
    if (text !== this.shown) {
      this.shown = text;
      this.snow.setText(text);
    }
    this.snow.step(dt);
    this.fw.step(dt);
  }
  draw(buf: PixelBuffer) {
    this.snow.draw(buf);
    this.fw.draw(buf);
    if (!this.done) {
      const label = `until ${this.year}`;
      const tb = this.snow.textBox;
      buf.text(Math.floor((buf.w - label.length) / 2), Math.ceil((tb.y + tb.h) / 2) + 1, label, rgb(190, 205, 235));
    }
  }
}

export const SCENES = {
  snow: (w: number, h: number, o: SceneOptions) => new SnowScene(w, h, o),
  fire: (w: number, h: number, o: SceneOptions) => new FireScene(w, h, o),
  fireworks: (w: number, h: number, o: SceneOptions) => new FireworksScene(w, h, o),
  lights: (w: number, h: number, o: SceneOptions) => new LightsScene(w, h, o),
  countdown: (w: number, h: number, o: SceneOptions) => new CountdownScene(w, h, o),
} satisfies Record<string, (w: number, h: number, o: SceneOptions) => Scene>;

export type SceneName = keyof typeof SCENES;

/** Seasonal default greeting. */
export function greeting(now = new Date()): string {
  const m = now.getMonth();
  const d = now.getDate();
  if (m === 11 && d >= 20 && d <= 26) return 'Merry Christmas';
  if ((m === 11 && d > 26) || (m === 0 && d <= 7)) return `Happy ${m === 0 ? now.getFullYear() : now.getFullYear() + 1}`;
  return 'Happy Holidays';
}

export { PixelBuffer, hsl };
