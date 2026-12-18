import { createRng, range } from '../../core/rng';
import { Frost } from '../../sims/frost';
import { Coverage } from '../gen';
import { reducedMotion } from '../ticker';
import { type Behavior, emit, fit, onResize, opt, part, seedOf } from './util';

export interface ScratchOptions {
  /** Fraction scratched away before the rest melts. Default 0.55. */
  threshold?: number;
  /** Brush radius in px. Default 22. */
  brush?: number;
  /** Hint drawn on the frost. Default "Scratch the frost". Empty for none. */
  label?: string;
  seed?: number;
}

export interface ScratchHandle extends Behavior {
  reveal(): void;
  /** Frost it over again. */
  reset(): void;
  /** Fraction scratched away, 0..1. */
  readonly progress: number;
}

/** Paint a frosted pane: pale haze, grain and Frost-sim crystals. */
function paintFrost(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, label: string) {
  const rng = createRng(seed);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#eef7ff');
  g.addColorStop(0.5, '#d4e9fa');
  g.addColorStop(1, '#bcdcf4');
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < (w * h) / 90; i++) ctx.fillRect(rng() * w, rng() * h, range(rng, 0.6, 1.6), range(rng, 0.6, 1.6));
  const fr = new Frost(w, h, { reach: 0.6, speed: 60, cell: 12, rng });
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    for (const [x1, y1, x2, y2, lw] of fr.step(1 / 30)) {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
  if (label) {
    ctx.font = `600 ${Math.max(12, Math.min(18, w / 18))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(28,62,96,.6)';
    ctx.fillText(label, w / 2, h / 2);
  }
}

/**
 * A frosted pane over the element's content. Scratch it off with the pointer;
 * past the threshold the rest melts and `wfx:reveal` fires. Enter or Space
 * reveals it from the keyboard.
 */
export function scratch(el: HTMLElement, o: ScratchOptions = {}): ScratchHandle {
  const threshold = opt(el, 'threshold', o.threshold, 0.55);
  const brush = opt(el, 'brush', o.brush, 22);
  const label = opt(el, 'label', o.label, 'Scratch the frost');
  const seed = seedOf(el, o.seed);
  const { el: canvas, made } = part(el, 'wfx-scratch__frost', 'canvas');
  const { el: hint, made: madeHint } = part(el, 'wfx-sr', 'span');
  hint.removeAttribute('aria-hidden');
  hint.textContent = 'Frosted over. Press Enter to reveal.';
  if (!hint.id) hint.id = `wfx-hint-${(Math.random() * 1e9) | 0}`;
  const hadTab = el.hasAttribute('tabindex');
  if (!hadTab) el.tabIndex = 0;
  el.setAttribute('aria-describedby', hint.id);

  let ctx: CanvasRenderingContext2D | null = null;
  let cov = new Coverage(1, 1);
  let w = 0;
  let h = 0;
  let done = false;
  let drawing = false;
  let lx = 0;
  let ly = 0;

  const paint = () => {
    if (!w || !h) return;
    ctx = fit(canvas, w, h);
    paintFrost(ctx, w, h, seed, label);
    cov = new Coverage(w, h, 12);
  };
  const stopSize = onResize(el, (nw, nh) => {
    if (done || (Math.abs(nw - w) < 2 && Math.abs(nh - h) < 2)) return;
    w = nw;
    h = nh;
    paint();
  });

  const reveal = () => {
    if (done) return;
    done = true;
    canvas.classList.add('is-gone');
    el.classList.add('is-revealed');
    hint.textContent = '';
    window.setTimeout(() => done && (canvas.hidden = true), reducedMotion() ? 0 : 650);
    emit(el, 'wfx:reveal');
  };
  const scrape = (x0: number, y0: number, x1: number, y1: number) => {
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = brush * 2;
    ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 + 0.01, y1);
    ctx.stroke();
    cov.line(x0, y0, x1, y1, brush);
    if (cov.fraction() >= threshold) reveal();
  };
  const local = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };
  const down = (e: PointerEvent) => {
    if (done) return;
    drawing = true;
    canvas.setPointerCapture?.(e.pointerId);
    [lx, ly] = local(e);
    scrape(lx, ly, lx, ly);
  };
  const move = (e: PointerEvent) => {
    if (!drawing || done) return;
    const [x, y] = local(e);
    scrape(lx, ly, x, y);
    lx = x;
    ly = y;
  };
  const up = () => (drawing = false);
  const key = (e: KeyboardEvent) => {
    if (e.target !== el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    reveal();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  el.addEventListener('keydown', key);

  return {
    reveal,
    reset() {
      done = false;
      canvas.hidden = false;
      canvas.classList.remove('is-gone');
      el.classList.remove('is-revealed');
      hint.textContent = 'Frosted over. Press Enter to reveal.';
      paint();
    },
    get progress() {
      return done ? 1 : cov.fraction();
    },
    destroy() {
      stopSize();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      el.removeEventListener('keydown', key);
      el.removeAttribute('aria-describedby');
      if (!hadTab) el.removeAttribute('tabindex');
      el.classList.remove('is-revealed');
      if (made) canvas.remove();
      if (madeHint) hint.remove();
    },
  };
}
