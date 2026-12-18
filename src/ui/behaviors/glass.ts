import { createRng } from '../../core/rng';
import { Frost } from '../../sims/frost';
import { onVisible, reducedMotion, tick } from '../ticker';
import { type Behavior, fit, onResize, opt, part, seedOf } from './util';

export interface GlassOptions {
  /** Grow ice crystals in from the edges. Default: `data-frost-edge` present. */
  frostEdge?: boolean;
  /** Let the cursor wipe the frost away (it grows back). Default: `data-wipe` present. */
  wipe?: boolean;
  /** How far frost reaches in, as a fraction of the smaller side. Default 0.3. */
  reach?: number;
  /** Crystal colour. */
  color?: string;
  seed?: number;
}

export interface GlassHandle extends Behavior {
  /** Wipe all frost; it grows back. */
  clear(): void;
}

/** Live frost crystals on a `.wfx-glass` surface, grown by the shared Frost sim. */
export function glass(el: HTMLElement, o: GlassOptions = {}): GlassHandle {
  const wipe = opt(el, 'wipe', o.wipe, el.hasAttribute('data-wipe'));
  const edge = opt(el, 'frostEdge', o.frostEdge, el.hasAttribute('data-frost-edge')) || wipe;
  if (!edge) return { destroy() {}, clear() {} };
  const { el: canvas, made } = part(el, 'wfx-glass__frost', 'canvas', 'prepend');
  const color = opt(el, 'color', o.color, 'rgba(255,255,255,.6)');
  const frost = new Frost(1, 1, { reach: opt(el, 'reach', o.reach, 0.3), speed: 46, cell: 14, rng: createRng(seedOf(el, o.seed)) });
  let ctx: CanvasRenderingContext2D | null = null;
  let w = 0;
  let h = 0;
  let grow = 0;
  let pause = 0;
  let visible = true;
  const reduced = reducedMotion();

  const draw = (segs: ReturnType<Frost['step']>) => {
    if (!ctx) return;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (const [x1, y1, x2, y2, lw] of segs) {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  };

  const t = tick((dt) => {
    if (!visible || !ctx) return false;
    if (pause > 0) {
      pause -= dt;
      return true;
    }
    grow -= dt;
    draw(frost.step(dt));
    return grow > 0;
  });

  const stopSize = onResize(el, (nw, nh) => {
    if (Math.abs(nw - w) < 2 && Math.abs(nh - h) < 2) return;
    w = nw;
    h = nh;
    ctx = fit(canvas, w, h);
    frost.resize(w, h);
    if (reduced) {
      // Grow the final state at once instead of animating it.
      for (let i = 0; i < 400; i++) draw(frost.step(1 / 30));
      return;
    }
    grow = 10;
    t.wake();
  });
  const stopVis = onVisible(el, (v) => {
    visible = v;
    if (v && grow > 0) t.wake();
  });

  let lx = 0;
  let ly = 0;
  const rub = (x: number, y: number, r: number) => {
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    frost.wipe(x, y, r);
  };
  const onMove = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    const n = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / 8));
    for (let i = 1; i <= n; i++) rub(lx + ((x - lx) * i) / n, ly + ((y - ly) * i) / n, 30);
    lx = x;
    ly = y;
    // Regrow after the cursor rests for a moment.
    pause = 0.9;
    grow = Math.max(grow, 6);
    if (!reduced) t.wake();
  };
  const onEnter = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    lx = e.clientX - b.left;
    ly = e.clientY - b.top;
  };
  if (wipe) {
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
  }

  return {
    clear() {
      ctx?.clearRect(0, 0, w, h);
      frost.resize(w, h);
      grow = 10;
      pause = 1;
      t.wake();
    },
    destroy() {
      t.stop();
      stopSize();
      stopVis();
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      if (made) canvas.remove();
    },
  };
}
