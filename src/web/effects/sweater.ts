import { type SweaterOptions, type SweaterPattern, inkFor, knit } from '../../sims/sweater';
import { isBrowser } from '../stage';
import { type Target, resolve } from '../surfaces';

export interface SweaterRenderOptions extends SweaterOptions {
  /** Stitch size in CSS px. Default 8. */
  stitch?: number;
}

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/** Draw a knit chart as real-looking stitches (each one a little "V"). */
export function drawKnit(ctx: CanvasRenderingContext2D, p: SweaterPattern, s: number) {
  const sh = s * 1.1;
  ctx.fillStyle = shade(p.palette[0], 0.55);
  ctx.fillRect(0, 0, p.w * s, p.h * sh);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      const col = p.palette[p.cells[y * p.w + x]];
      const cx = x * s + s / 2;
      const cy = y * sh + sh / 2;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + side * s * 0.22, cy);
        ctx.rotate(side * 0.5);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.24, sh * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shade(col, 1.25);
        ctx.beginPath();
        ctx.ellipse(-s * 0.06, -sh * 0.12, s * 0.08, sh * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

/** Render a knitted sweater pattern to a canvas (for downloads, previews or WebGL textures). */
export function sweaterCanvas(opts: SweaterRenderOptions = {}): HTMLCanvasElement {
  const p = knit(opts);
  const s = opts.stitch ?? 8;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const c = document.createElement('canvas');
  c.width = Math.ceil(p.w * s * dpr);
  c.height = Math.ceil(p.h * s * 1.1 * dpr);
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  drawKnit(ctx, p, s);
  return c;
}

export interface SweaterHandle {
  /** Restore the elements' original backgrounds. */
  (): void;
  /** Re-knit with new options and re-apply to the same elements. */
  update(opts: SweaterRenderOptions): void;
}

/**
 * Give elements an ugly-sweater background. Returns a function that restores
 * them; it also has `.update(opts)` to re-knit in place.
 */
export function sweater(target: Target, opts: SweaterRenderOptions = {}): SweaterHandle {
  const noop = Object.assign(() => {}, { update() {} });
  if (!isBrowser()) return noop;
  const els = resolve(target) as HTMLElement[];
  const prev = els.map((el) => {
    const st = el.style;
    return [st.backgroundImage, st.backgroundSize, st.backgroundRepeat] as const;
  });
  let current = opts;
  let dead = false;
  const apply = (o: SweaterRenderOptions) => {
    const c = sweaterCanvas(o);
    const url = c.toDataURL('image/png');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const el of els) {
      el.style.backgroundImage = `url(${url})`;
      el.style.backgroundSize = `${c.width / dpr}px ${c.height / dpr}px`;
      el.style.backgroundRepeat = 'repeat';
      el.style.setProperty('--wfx-ink', inkFor(o.palette));
    }
  };
  apply(current);
  const restore = () => {
    if (dead) return;
    dead = true;
    els.forEach((el, i) => {
      [el.style.backgroundImage, el.style.backgroundSize, el.style.backgroundRepeat] = prev[i];
      el.style.removeProperty('--wfx-ink');
    });
  };
  return Object.assign(restore, {
    update(o: SweaterRenderOptions) {
      if (dead) return;
      current = { ...current, ...o };
      apply(current);
    },
  });
}
