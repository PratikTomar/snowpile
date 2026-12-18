import { Frost } from '../../sims/frost';
import { type Effect, type Handle, isBrowser, makeHandle, noopHandle } from '../stage';

export interface FrostOptions {
  /** How far ice reaches in from the edges (fraction of the smaller side). Default 0.2. */
  reach?: number;
  /** Clear the glass with the cursor: on `hover`, only while dragging (`drag`), or never. Default `hover`. */
  wipe?: 'hover' | 'drag' | false;
  /** Wipe radius in px. Default 46. */
  radius?: number;
  /** Ice colour. Default a cold white. */
  color?: string;
  /** Soft misty haze along the edges. Default true. */
  haze?: boolean;
}

export interface FrostHandle extends Handle {
  /** Wipe the whole window clear; frost grows back. */
  clear(): void;
}

/** Ice crystals creep in from the window edges; wipe them away like breath on glass. */
export function frost(opts: FrostOptions = {}): FrostHandle {
  if (!isBrowser()) return noopHandle({ clear() {} });
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d')!;
  const sim = new Frost(1, 1, { reach: opts.reach ?? 0.2 });
  const radius = opts.radius ?? 46;
  const wipe = opts.wipe ?? 'hover';
  let lastX = -1;
  let lastY = -1;

  const fit = (w: number, h: number) => {
    if (layer.width === w && layer.height === h) return;
    layer.width = w;
    layer.height = h;
    sim.resize(w, h);
  };

  const erase = (x: number, y: number) => {
    lctx.save();
    lctx.globalCompositeOperation = 'destination-out';
    const g = lctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    lctx.restore();
    sim.wipe(x, y, radius);
  };

  const effect: Effect = {
    layer: 10,
    update(dt, st) {
      fit(Math.ceil(st.w), Math.ceil(st.h));
      const segs = sim.step(st.reduced ? dt * 0.3 : dt);
      if (segs.length) {
        lctx.lineCap = 'round';
        lctx.strokeStyle = opts.color ?? 'rgba(236,246,255,0.55)';
        for (const [x1, y1, x2, y2, w] of segs) {
          lctx.lineWidth = w;
          lctx.beginPath();
          lctx.moveTo(x1, y1);
          lctx.lineTo(x2, y2);
          lctx.stroke();
        }
      }
      const p = st.pointer;
      if (wipe && p.active && (wipe === 'hover' || p.down)) {
        const moved = Math.hypot(p.x - lastX, p.y - lastY);
        if (moved > 4) {
          // Interpolate along fast strokes so the wipe has no gaps.
          const steps = Math.min(12, Math.ceil(moved / (radius * 0.4)));
          for (let k = 1; k <= steps; k++) erase(lastX < 0 ? p.x : lastX + ((p.x - lastX) * k) / steps, lastY < 0 ? p.y : lastY + ((p.y - lastY) * k) / steps);
          lastX = p.x;
          lastY = p.y;
        }
      } else lastX = lastY = -1;
    },
    draw(ctx, st) {
      if (opts.haze !== false) {
        const r = Math.max(st.w, st.h) * 0.75;
        const g = ctx.createRadialGradient(st.w / 2, st.h / 2, r * 0.45, st.w / 2, st.h / 2, r);
        g.addColorStop(0, 'rgba(220,235,255,0)');
        g.addColorStop(1, 'rgba(220,235,255,0.22)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, st.w, st.h);
      }
      ctx.drawImage(layer, 0, 0, st.w, st.h);
    },
  };

  return makeHandle(effect, {
    clear() {
      lctx.clearRect(0, 0, layer.width, layer.height);
      sim.resize(layer.width, layer.height);
    },
  });
}
