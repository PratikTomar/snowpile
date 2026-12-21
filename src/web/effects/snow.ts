import { Flakes } from '../../sims/flakes';
import { Pile } from '../../sims/pile';
import { type Effect, type Handle, type Stage, getStage, isBrowser, makeHandle, noopHandle } from '../stage';
import { type Fit, type Surface, type Target, SurfaceSet } from '../surfaces';

export interface SnowOptions {
  /** Elements snow piles up on. Default: headings, buttons and `[data-winter-catch]`. `false` to disable. */
  accumulate?: Target | false;
  /** Measure text lines (`text`), the border box (`box`) or decide per tag (`auto`). */
  fit?: Fit;
  /** Flakes per megapixel of viewport. Default 200. */
  density?: number;
  /** Fall speed of near flakes in px/s. Default 70. */
  speed?: number;
  /** Steady wind in px/s (negative blows left). Default 0. */
  wind?: number;
  /** Flake radius range in px. Default [1, 3.6]. */
  size?: [number, number];
  color?: string;
  /** Draw a line along the top of settled snow, so it reads on white and pale pages. */
  outline?: string;
  /** Max pile depth in px. Default 26. */
  depth?: number;
  /** How fast snow builds up (1 = natural, 5 = snowstorm). Default 1. */
  rate?: number;
  /** Hovering the cursor over a pile melts it. Default true. */
  melt?: boolean;
  /** Clicking a snowy element knocks the snow off. Default true. */
  shake?: boolean;
  /** Moving the cursor blows flakes around. Default true. */
  gust?: boolean;
  /** Pile snow along the bottom of the viewport too. Default false. */
  ground?: boolean;
  /** Start with this much snow already settled (px). Default 0. */
  preload?: number;
  seed?: number;
}

export interface SnowHandle extends Handle {
  /** Knock all the snow off every surface. */
  shake(): void;
  /** Remove all settled snow instantly. */
  clear(): void;
  /** Change options live (density, wind, speed, rate, melt, shake, gust, ground, color, outline). */
  set(opts: Partial<SnowOptions>): void;
}

const DEFAULT_CATCH = 'h1, h2, button, .btn, [data-winter-catch]';

function sprite(color: string, crystal: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const s = (c.width = c.height = 32);
  const g = c.getContext('2d')!;
  if (crystal) {
    g.translate(s / 2, s / 2);
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineWidth = 2;
    g.shadowColor = color;
    g.shadowBlur = 3;
    for (let k = 0; k < 6; k++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -13);
      g.moveTo(0, -7);
      g.lineTo(-4, -11);
      g.moveTo(0, -7);
      g.lineTo(4, -11);
      g.stroke();
    }
  } else {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, color);
    grd.addColorStop(0.45, color);
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
  }
  return c;
}

interface PileState {
  pile: Pile;
  spill: number;
}

export function snow(opts: SnowOptions = {}): SnowHandle {
  if (!isBrowser()) return noopHandle({ shake() {}, clear() {}, set() {} });
  const o = { ...opts };
  const stage = getStage();
  const flakes = new Flakes({
    capacity: 2400,
    speed: o.speed ?? 70,
    minSize: o.size?.[0] ?? 1,
    maxSize: o.size?.[1] ?? 3.6,
  });
  let dot = sprite(o.color ?? '#ffffff', false);
  let star = sprite(o.color ?? '#ffffff', true);
  const surfaces = o.accumulate === false ? null : new SurfaceSet(o.accumulate ?? DEFAULT_CATCH, o.fit);
  const piles = new Map<Element, PileState[]>();
  const ground: PileState = { pile: new Pile(stage.w || 1, { maxDepth: (o.depth ?? 26) * 1.6, colW: 3 }), spill: 0 };
  let current: Surface[] = [];
  let spawnAcc = 0;
  let primed = false;

  const pileFor = (s: Surface): PileState => {
    let list = piles.get(s.el);
    if (!list) piles.set(s.el, (list = []));
    let st = list[s.line];
    if (!st) {
      st = list[s.line] = { pile: new Pile(s.w, { maxDepth: o.depth ?? 26, repose: 1.1 }), spill: 0 };
      if (o.preload) {
        for (let k = 0; k < s.w / 3; k++) st.pile.deposit(Math.random() * s.w, o.preload * 3 * Math.random() ** 2);
        for (let k = 0; k < 20; k++) st.pile.relax(2);
      }
    } else if (Math.abs(st.pile.width - s.w) > 0.5) st.pile.resize(s.w);
    return st;
  };

  const spawnFrom = (x: number, y: number, n: number, pop: number) => {
    for (let k = 0; k < n; k++) {
      const i = flakes.spawn(x + (Math.random() - 0.5) * 6, y - Math.random() * 6, 0.75 + Math.random() * 0.25, (Math.random() - 0.5) * 60, -Math.random() * pop);
      if (i >= 0) flakes.ghost[i] = 0.35;
    }
  };

  const shakeSurface = (s: Surface, st: PileState) => {
    // About one flake per flake's worth of snow, so the cloud matches the pile.
    let acc = 0;
    if (st.pile.mass() > 20) document.dispatchEvent(new CustomEvent('snowpile:shake'));
    const unit = 6 * (o.rate ?? 1);
    for (const [x, h] of st.pile.shake()) {
      acc += h * st.pile.colW;
      const n = Math.floor(acc / unit);
      acc -= n * unit;
      if (n) spawnFrom(s.x + x, s.y - h * 0.5, Math.min(n, 4), 140);
    }
  };

  const target = (st: Stage) => (o.density ?? 200) * ((st.w * st.h) / 1e6) * st.quality * (st.reduced ? 0.3 : 1);

  const effect: Effect = {
    layer: 5,
    update(dt, st) {
      const w = st.w;
      const h = st.h;
      const p = st.pointer;
      flakes.speed = (o.speed ?? 70) * (st.reduced ? 0.45 : 1);
      // Spawn to keep a steady flow; fill the sky instantly on the first frame.
      const want = target(st);
      if (!primed) {
        primed = true;
        while (flakes.n < want) flakes.spawn(Math.random() * w, Math.random() * h);
      }
      spawnAcc += want * (flakes.speed * 0.7 / Math.max(200, h)) * dt;
      while (spawnAcc >= 1) {
        spawnAcc--;
        if (flakes.n < want * 1.1) flakes.spawn(Math.random() * (w + 40) - 20, -8);
      }
      if (o.gust !== false && p.active) {
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 150) flakes.gust(p.x, p.y, 110, p.vx * 1.8 * dt, p.vy * 1.8 * dt);
      }

      current = surfaces ? surfaces.update(w, h) : [];
      const rate = (o.rate ?? 1) * 4;
      flakes.step(dt, w, h, o.wind ?? 0, (i, prevY) => {
        if (flakes.z[i] < 0.35) return false; // far flakes fall behind the page
        const x = flakes.x[i];
        const y = flakes.y[i];
        for (const s of current) {
          if (!s.visible || x < s.x || x > s.x + s.w) continue;
          const st = pileFor(s);
          const top = s.y - st.pile.heightAt(x - s.x);
          if (prevY <= top + 1 && y >= top) {
            st.pile.deposit(x - s.x, flakes.r[i] * rate);
            return true;
          }
        }
        if (o.ground && y >= h - ground.pile.heightAt(x)) {
          ground.pile.deposit(x, flakes.r[i] * rate * 0.4);
          return true;
        }
        return false;
      });

      // Settle, spill over the edges, melt under the cursor.
      const melting = o.melt !== false && p.active;
      for (const s of current) {
        const st = pileFor(s);
        st.pile.relax(3);
        const [l, r] = st.pile.takeSpill();
        st.spill += l + r;
        if (st.spill > 5 && s.visible) {
          const left = l >= r;
          st.spill -= 5;
          spawnFrom(left ? s.x - 3 : s.x + s.w + 3, s.y - 2, 1, 10);
        }
        if (melting && p.x > s.x - 20 && p.x < s.x + s.w + 20 && p.y > s.y - 60 && p.y < s.y + Math.min(40, s.h)) {
          st.pile.melt(p.x - s.x, 34, 42 * dt);
        }
      }
      if (o.ground) {
        ground.pile.resize(w);
        ground.pile.relax(1);
        ground.pile.takeSpill();
        if (melting) ground.pile.melt(p.x, 40, 30 * dt);
      }
    },

    draw(ctx, st) {
      // While paused, keep the piles attached to their elements as the page scrolls.
      if (effect.paused && surfaces) current = surfaces.update(st.w, st.h);
      // Flakes: soft dots, with sparkly crystals for big near ones.
      const k = stage.dpr;
      for (let i = 0; i < flakes.n; i++) {
        const z = flakes.z[i];
        const r = flakes.r[i];
        ctx.globalAlpha = 0.3 + 0.7 * z;
        if (r > 2.6 && z > 0.8) {
          const d = r * 3.2;
          const c = Math.cos(flakes.rot[i]);
          const sn = Math.sin(flakes.rot[i]);
          ctx.setTransform(c * k, sn * k, -sn * k, c * k, flakes.x[i] * k, flakes.y[i] * k);
          ctx.drawImage(star, -d / 2, -d / 2, d, d);
          ctx.setTransform(k, 0, 0, k, 0, 0);
        } else {
          const d = r * 2.6;
          ctx.drawImage(dot, flakes.x[i] - d / 2, flakes.y[i] - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
      for (const s of current) {
        const st = piles.get(s.el)?.[s.line];
        if (st && s.visible) drawPile(ctx, st.pile, s.x, s.y, s.w, o.outline);
      }
      if (o.ground) drawPile(ctx, ground.pile, 0, stage.h + 2, stage.w, o.outline);
    },

    down(x, y) {
      if (o.shake === false) return;
      for (const s of current) {
        const st = piles.get(s.el)?.[s.line];
        if (!st || st.pile.mass() < 1) continue;
        const r = s.el.getBoundingClientRect();
        const onEl = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        const onSnow = x >= s.x && x <= s.x + s.w && y >= s.y - 40 && y <= s.y + 6;
        if (onEl || onSnow) shakeSurface(s, st);
      }
    },
  };

  return makeHandle(
    effect,
    {
      shake() {
        for (const s of current) {
          const st = piles.get(s.el)?.[s.line];
          if (st) shakeSurface(s, st);
        }
      },
      clear() {
        for (const list of piles.values()) for (const st of list) st.pile.shake();
        ground.pile.shake();
      },
      set(next: Partial<SnowOptions>) {
        Object.assign(o, next);
        if (next.color) {
          dot = sprite(next.color, false);
          star = sprite(next.color, true);
        }
      },
    },
    () => surfaces?.destroy(),
  );
}

/** Draw one pile as soft, rounded snow caps sitting on the line y (one shape per run of snow). */
let smooth = new Float32Array(0);
export function drawPile(ctx: CanvasRenderingContext2D, pile: Pile, x: number, y: number, w: number, outline?: string) {
  const src = pile.h;
  const n = src.length;
  // Soften the heightmap for display (5-tap blur) so caps look puffy, not spiky.
  if (smooth.length < n) smooth = new Float32Array(n * 2);
  const h = smooth;
  for (let i = 0; i < n; i++) {
    const a = src[i > 1 ? i - 2 : 0];
    const b = src[i > 0 ? i - 1 : 0];
    const d = src[i < n - 1 ? i + 1 : n - 1];
    const e = src[i < n - 2 ? i + 2 : n - 1];
    h[i] = (a + 2 * b + 3 * src[i] + 2 * d + e) / 9;
  }
  const cw = w / n;
  let c = 0;
  while (c < n) {
    while (c < n && h[c] < 0.35) c++;
    if (c >= n) break;
    const a = c;
    let max = 0;
    while (c < n && h[c] >= 0.35) max = Math.max(max, h[c++]);
    const b = c; // run is [a, b)
    if (max < 0.8 && b - a < 3) continue;
    const path = new Path2D();
    const x0 = x + a * cw;
    path.moveTo(x0, y);
    let px = x0;
    let py = y - h[a] * 0.5;
    path.lineTo(px, py);
    for (let k = a; k < b; k++) {
      const cx = x + (k + 0.5) * cw;
      const cy = y - h[k];
      path.quadraticCurveTo(px, py, (px + cx) / 2, (py + cy) / 2);
      px = cx;
      py = cy;
    }
    const x1 = x + b * cw;
    path.quadraticCurveTo(px, py, x1, y - h[b - 1] * 0.5);
    // The outline follows the snow only, not the flat edge it rests on.
    const top = outline ? new Path2D(path) : path;
    path.lineTo(x1, y);
    path.closePath();
    const g = ctx.createLinearGradient(0, y - max, 0, y);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.65, '#eef4fc');
    g.addColorStop(1, '#c9d8ee');
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.strokeStyle = outline ?? 'rgba(255,255,255,0.9)';
    ctx.lineWidth = outline ? 1.3 : 0.8;
    ctx.stroke(top);
  }
}
