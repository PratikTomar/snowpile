import { Aurora } from '../../sims/aurora';
import { type Effect, type Handle, isBrowser, makeHandle, noopHandle } from '../stage';
import { type Target, resolve } from '../surfaces';

export interface AuroraOptions {
  /** Element to fill (its box clips the light). Default: the top of the window. */
  target?: Target;
  /** Height in px. Default: the element's height, or 45% of the window. */
  height?: number;
  /** One colour per curtain, back to front (hex). */
  colors?: string[];
  /** 0..1. Default 0.6. */
  opacity?: number;
  /** Default 1. */
  speed?: number;
}

/** A ray: bright at the hem, fading as it rises. */
function ray(color: string) {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 64);
  grd.addColorStop(0, `${color}00`);
  grd.addColorStop(0.55, `${color}55`);
  grd.addColorStop(0.9, `${color}ee`);
  grd.addColorStop(1, `${color}00`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 1, 64);
  return c;
}

/** Northern lights. Best over dark backgrounds, where the light has something to add to. */
export function aurora(opts: AuroraOptions = {}): Handle {
  if (!isBrowser()) return noopHandle({});
  const colors = opts.colors ?? ['#3f7fd0', '#38c7a0', '#7be08a'];
  const rays = colors.map(ray);
  const sim = new Aurora(colors.length);
  const el = opts.target ? resolve(opts.target)[0] : null;
  // Drawn small, then scaled up, which blurs the columns together for free.
  const buf = document.createElement('canvas');
  buf.width = 160;
  buf.height = 72;
  const g = buf.getContext('2d')!;
  let rect = { x: 0, y: 0, w: 0, h: 0 };
  let shown = 0;

  const effect: Effect = {
    layer: 1,
    update(dt, st) {
      sim.step(dt * (opts.speed ?? 1) * (st.reduced ? 0 : 1));
      shown = Math.min(1, shown + dt / 2);
      if (el) {
        const r = el.getBoundingClientRect();
        rect = { x: r.left, y: r.top, w: r.width, h: Math.min(r.height, opts.height ?? r.height) };
      } else rect = { x: 0, y: 0, w: st.w, h: opts.height ?? st.h * 0.45 };
    },
    draw(ctx, st) {
      const { x, y, w, h } = rect;
      if (y > st.h || y + h < 0 || w < 2) return;
      const { width: bw, height: bh } = buf;
      g.clearRect(0, 0, bw, bh);
      g.globalCompositeOperation = 'lighter';
      for (let b = 0; b < sim.bands; b++)
        for (let i = 0; i < bw; i++) {
          const c = sim.at(b, (i + 0.5) / bw);
          g.globalAlpha = c.a;
          g.drawImage(rays[b], i, (c.y - c.len) * bh, 1, c.len * bh);
        }
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = (opts.opacity ?? 0.6) * shown;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(buf, x, y, w, h);
    },
  };
  return makeHandle(effect, {});
}
