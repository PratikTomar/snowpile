import { Icicles } from '../../sims/icicles';
import { type Effect, type Handle, isBrowser, makeHandle, noopHandle } from '../stage';
import { type Surface, type Target, SurfaceSet } from '../surfaces';

export interface IciclesOptions {
  /** Elements to hang icicles under. Default: `nav, header, [data-winter-icicles]`. */
  target?: Target;
  /** Max icicle length in px. Default 46. */
  length?: number;
  /** Average spacing in px. Default 26. */
  spacing?: number;
  /** Seconds to grow. Default 40. Set 0 to start fully grown. */
  growTime?: number;
  /** Clicking near an icicle snaps it off. Default true. */
  snap?: boolean;
  /** Draw a thin rim of ice along the edge. Default true. */
  rim?: boolean;
}

export interface IciclesHandle extends Handle {
  /** Snap every icicle off. */
  snapAll(): void;
}

export function icicles(opts: IciclesOptions = {}): IciclesHandle {
  if (!isBrowser()) return noopHandle({ snapAll() {} });
  const surfaces = new SurfaceSet(opts.target ?? 'nav, header, [data-winter-icicles]', 'box');
  const sims = new Map<Element, Icicles>();
  let current: Surface[] = [];
  const instant = opts.growTime === 0;

  const simFor = (s: Surface) => {
    let sim = sims.get(s.el);
    if (!sim) {
      sim = new Icicles(s.w, { maxLength: opts.length, spacing: opts.spacing, growTime: instant ? 1 : opts.growTime });
      if (instant) for (const ic of sim.list) ic.len = ic.max;
      sims.set(s.el, sim);
    } else sim.resize(s.w);
    return sim;
  };

  const effect: Effect = {
    layer: 4,
    update(dt, st) {
      current = surfaces.update(st.w, st.h);
      for (const s of current) simFor(s).step(st.reduced ? dt * 0.3 : dt, s.x, s.y + s.h, st.h + 20);
    },
    draw(ctx) {
      for (const s of current) {
        const sim = sims.get(s.el);
        if (!sim || !s.visible) continue;
        const by = s.y + s.h;
        if (opts.rim !== false) {
          ctx.fillStyle = 'rgba(236,246,255,0.85)';
          ctx.fillRect(s.x, by - 1, s.w, 3);
        }
        for (const ic of sim.list) if (ic.len > 0.5 && ic.wait <= 0) drawIcicle(ctx, s.x + ic.x, by, ic.w, ic.len, 0);
      }
      for (const sim of sims.values()) {
        ctx.fillStyle = 'rgba(200,230,255,0.9)';
        for (const d of sim.drops) {
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, 1.4, 2.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const f of sim.falling) drawIcicle(ctx, f.x, f.y, f.w, f.len, f.a);
        ctx.fillStyle = 'rgba(225,242,255,0.9)';
        for (const sh of sim.shards) ctx.fillRect(sh.x, sh.y, 2, 2);
      }
    },
    down(x, y) {
      if (opts.snap === false) return;
      for (const s of current) {
        const by = s.y + s.h;
        if (x >= s.x && x <= s.x + s.w && y > by - 12 && y < by + (opts.length ?? 46) + 8) simFor(s).snap(x, s.x, by, 36);
      }
    },
  };

  return makeHandle(
    effect,
    {
      snapAll() {
        for (const s of current) simFor(s).snap(s.x + s.w / 2, s.x, s.y + s.h, 1e6);
      },
    },
    () => surfaces.destroy(),
  );
}

function drawIcicle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, len: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, 'rgba(190,225,250,0.75)');
  g.addColorStop(0.35, 'rgba(250,253,255,0.95)');
  g.addColorStop(1, 'rgba(150,200,235,0.6)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(-w * 0.3, len * 0.55, 0, len);
  ctx.quadraticCurveTo(w * 0.32, len * 0.5, w / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-w * 0.15, 1);
  ctx.lineTo(-w * 0.05, len * 0.7);
  ctx.stroke();
  ctx.restore();
}
