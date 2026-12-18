import { Rope } from '../../sims/rope';
import { type Effect, type Handle, isBrowser, makeHandle, noopHandle } from '../stage';
import { type Surface, type Target, SurfaceSet } from '../surfaces';

export interface LightsOptions {
  /** Elements to string lights along. Default: the top of the window. */
  target?: Target;
  /** Which edge of the element to hang from. Default `bottom` for elements. */
  edge?: 'top' | 'bottom';
  colors?: string[];
  /** Distance between pins (one swag) in px. Default 180. */
  span?: number;
  /** Extra rope length per swag; more = deeper sag. Default 0.09. */
  sag?: number;
  /** `twinkle` (random), `chase` (running) or `steady`. Default `twinkle`. */
  mode?: 'twinkle' | 'chase' | 'steady';
  /** Wire colour. */
  wire?: string;
}

export interface LightsHandle extends Handle {
  setMode(mode: NonNullable<LightsOptions['mode']>): void;
}

const COLORS = ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da3ff', '#ff7ad9', '#ff9f43'];

function glowSprite(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, color);
  grd.addColorStop(0.25, color + 'aa');
  grd.addColorStop(1, color + '00');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return c;
}

interface Strand {
  rope: Rope;
  ox: number;
  oy: number;
  w: number;
}

export function lights(opts: LightsOptions = {}): LightsHandle {
  if (!isBrowser()) return noopHandle({ setMode() {} });
  const colors = opts.colors ?? COLORS;
  const glows = colors.map(glowSprite);
  const surfaces = opts.target ? new SurfaceSet(opts.target, 'box') : null;
  const strands = new Map<Element | 'window', Strand>();
  const span = opts.span ?? 180;
  let mode = opts.mode ?? 'twinkle';
  let t = 0;

  const edgeOf = (s: Surface) => ((opts.edge ?? 'bottom') === 'bottom' ? s.y + s.h : s.y);

  const sync = (key: Element | 'window', x: number, y: number, w: number) => {
    let st = strands.get(key);
    if (!st || Math.abs(st.w - w) > 1) {
      st = { rope: Rope.hang(x, x + w, y, span, opts.sag ?? 0.09, 12), ox: x, oy: y, w };
      strands.set(key, st);
    } else {
      st.rope.translate(x - st.ox, y - st.oy);
      st.ox = x;
      st.oy = y;
    }
    return st;
  };

  const effect: Effect = {
    layer: 6,
    update(dt, s) {
      t += dt;
      if (surfaces) {
        const seen = new Set<Element>();
        for (const surf of surfaces.update(s.w, s.h)) {
          if (surf.line) continue;
          seen.add(surf.el);
          sync(surf.el, surf.x, edgeOf(surf), surf.w);
        }
        for (const k of strands.keys()) if (k !== 'window' && !seen.has(k)) strands.delete(k);
      } else sync('window', -4, 2, s.w + 8);
      const p = s.pointer;
      const wind = Math.sin(t * 0.7) * 40 + Math.sin(t * 1.9) * 15;
      for (const st of strands.values()) {
        if (p.active) st.rope.push(p.x, p.y, 46, p.vx * dt * 0.6, p.vy * dt * 0.6);
        st.rope.step(dt, s.reduced ? 0 : wind);
      }
    },
    draw(ctx) {
      for (const st of strands.values()) {
        const { x, y, n, pinned } = st.rope;
        ctx.strokeStyle = opts.wire ?? '#1f3326';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x[0], y[0]);
        for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(x[i], y[i], (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2);
        ctx.lineTo(x[n - 1], y[n - 1]);
        ctx.stroke();
        let b = 0;
        for (let i = 1; i < n - 1; i++) {
          if (pinned[i] || i % 2) continue;
          const ci = b % colors.length;
          const phase = b * 1.7 + ci;
          const lvl =
            mode === 'steady'
              ? 1
              : mode === 'chase'
                ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 4 - b * 0.6)) ** 2
                : 0.55 + 0.45 * Math.sin(t * (1.3 + (b % 5) * 0.37) + phase);
          b++;
          const ang = Math.atan2(y[i + 1] - y[i - 1], x[i + 1] - x[i - 1]);
          ctx.save();
          ctx.translate(x[i], y[i]);
          ctx.rotate(ang);
          ctx.fillStyle = '#25352b';
          ctx.fillRect(-2, -1, 4, 5);
          ctx.fillStyle = colors[ci];
          ctx.globalAlpha = 0.55 + 0.45 * lvl;
          ctx.beginPath();
          ctx.ellipse(0, 9, 3.4, 5.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.65 * lvl;
          ctx.drawImage(glows[ci], -22, -13, 44, 44);
          ctx.restore();
        }
      }
    },
    down(px, py) {
      for (const st of strands.values()) st.rope.push(px, py, 70, 0, -9);
    },
  };

  return makeHandle(effect, { setMode: (m: NonNullable<LightsOptions['mode']>) => void (mode = m) }, () => surfaces?.destroy());
}
