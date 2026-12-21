import { type RoughFill, inkMarkup, roughCurve, roughEllipse, roughLine, roughRect } from '../../core/rough';
import { createRng } from '../../core/rng';
import { type DoodleName, doodleSvg } from '../doodles';
import { svgUrl } from '../gen';
import { onVisible, reducedMotion } from '../ticker';
import { type Behavior, onResize, opt, part, seedOf } from './util';

export interface SketchOptions {
  /** `rect` (default) or `ellipse`. */
  shape?: 'rect' | 'ellipse';
  /** Shading: `none` (default), `hachure`, `cross`, `zigzag`, `dots` or `solid`. */
  fill?: RoughFill;
  /** Space between shading lines in px. Default 7. */
  gap?: number;
  /** 0 is a ruler, 1 is natural, 3 is a bumpy sleigh. Default 1. */
  roughness?: number;
  /** Corner radius in px. Default 4. */
  radius?: number;
  /** Line width in px. Default 1.6. */
  width?: number;
  /** Redraw the outline a few times when the pointer enters. Default true. */
  redraw?: boolean;
  seed?: number;
}

const VOID = /^(INPUT|TEXTAREA|SELECT|IMG)$/;

/**
 * Ink a `.wfx-sketch*` element: a hand-drawn outline and shading, sized to it.
 * Controls that cannot hold children get the drawing as a background image.
 */
export function sketch(el: HTMLElement, o: SketchOptions = {}): Behavior & { redraw(): void } {
  const shape = opt<string>(el, 'shape', o.shape, 'rect');
  const fill = opt<string>(el, 'fill', o.fill, 'none') as RoughFill;
  const gap = opt(el, 'gap', o.gap, 7);
  const roughness = opt(el, 'roughness', o.roughness, 1);
  const radius = opt(el, 'radius', o.radius, 4);
  const width = opt(el, 'width', o.width, 1.6);
  const live = opt(el, 'redraw', o.redraw, true);
  const base = seedOf(el, o.seed);
  const isVoid = VOID.test(el.tagName);
  const ink = isVoid ? null : part(el, 'wfx-sketch__ink', 'span', 'prepend');
  let w = 0;
  let h = 0;
  let turn = 0;
  let timer = 0;

  const draw = () => {
    if (w < 4 || h < 4) return;
    const rng = createRng(base + turn);
    const m = 2.5; // room for the wobble
    const s = { fill, gap, roughness };
    const d = shape === 'ellipse' ? roughEllipse(rng, w / 2, h / 2, w / 2 - m, h / 2 - m, s) : roughRect(rng, m, m, w - m * 2, h - m * 2, { ...s, radius });
    if (ink) {
      const body = inkMarkup(d, { fill, width, paper: 'var(--wfx-sketch-bg,none)', tint: 'var(--wfx-tint)', ink: 'var(--wfx-line,currentColor)' });
      ink.el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
    } else {
      const css = getComputedStyle(el);
      const line = css.getPropertyValue('--wfx-line').trim() || css.color;
      const body = inkMarkup(d, { fill, width, tint: css.getPropertyValue('--wfx-tint-solid').trim() || line, ink: line });
      el.style.backgroundImage = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
    }
    el.classList.add('is-drawn');
  };

  const stop = onResize(el, () => {
    const nw = el.offsetWidth;
    const nh = el.offsetHeight;
    if (Math.abs(nw - w) < 1 && Math.abs(nh - h) < 1) return;
    w = nw;
    h = nh;
    draw();
  });

  const redraw = () => {
    clearTimeout(timer);
    let left = 3;
    const step = () => {
      turn = left ? turn + 1 : 0; // end on the first drawing, so it always comes to rest the same
      draw();
      if (left--) timer = window.setTimeout(step, 90);
    };
    step();
  };
  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' && !reducedMotion()) redraw();
  };
  if (live && !isVoid) el.addEventListener('pointerenter', onEnter);

  return {
    redraw,
    destroy() {
      stop();
      clearTimeout(timer);
      el.removeEventListener('pointerenter', onEnter);
      el.classList.remove('is-drawn');
      if (!ink) el.style.backgroundImage = '';
      else if (ink.made) ink.el.remove();
      else ink.el.innerHTML = '';
    },
  };
}

export type MarkType = 'underline' | 'circle' | 'box' | 'highlight' | 'strike' | 'bracket';

export interface MarkOptions {
  /** Default `underline`. */
  type?: MarkType;
  /** Draw it when it scrolls into view. Default true; false shows it straight away. */
  animate?: boolean;
  seed?: number;
}

/** Annotate a few words with a pen: underline, circle, box, highlight, strike or brackets. */
export function mark(el: HTMLElement, o: MarkOptions = {}): Behavior {
  const type = opt<string>(el, 'mark', o.type, 'underline') as MarkType;
  const animate = opt(el, 'animate', o.animate, true);
  const seed = seedOf(el, o.seed);
  const { el: ink, made } = part(el, 'wfx-mark__ink', 'span');
  let seen = !animate || reducedMotion();
  if (!seen) el.classList.add('is-waiting');

  const stopSize = onResize(el, () => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (w < 2) return;
    const rng = createRng(seed);
    let d = '';
    if (type === 'circle') d = roughEllipse(rng, w / 2, h / 2, w / 2 + 9, h / 2 + 2).stroke;
    else if (type === 'box') d = roughRect(rng, -5, 0, w + 10, h).stroke;
    else if (type === 'strike') d = roughLine(rng, -3, h * 0.56, w + 3, h * 0.52);
    else if (type === 'highlight') d = roughLine(rng, 2, h * 0.56, w - 2, h * 0.54, { roughness: 1.2 });
    else if (type === 'bracket')
      for (const [x, k] of [[-5, 6], [w + 5, -6]]) d += roughCurve(rng, [[x + k, 1], [x, 2], [x, h - 2], [x + k, h - 1]]);
    else d = roughCurve(rng, [[0, h * 0.93], [w * 0.35, h * 0.89], [w * 0.7, h * 0.93], [w, h * 0.9]]);
    ink.innerHTML = `<svg width="${w}" height="${h}"><path pathLength="1" d="${d}" stroke-width="${type === 'highlight' ? r(h * 0.5) : r(Math.max(2, h * 0.05))}"/></svg>`;
    el.classList.add('is-drawn');
  });
  const stopVis = onVisible(el, (v) => {
    if (!v || seen) return;
    seen = true;
    el.classList.remove('is-waiting');
    el.classList.add('is-drawing');
  });
  return {
    destroy() {
      stopSize();
      stopVis();
      el.classList.remove('is-drawn', 'is-waiting', 'is-drawing');
      if (made) ink.remove();
      else ink.innerHTML = '';
    },
  };
}
const r = (v: number) => Math.round(v * 10) / 10;

/** Fill a `.wfx-doodle` with the winter doodle named in `data-doodle`. */
export function doodle(el: HTMLElement, o: { name?: DoodleName; roughness?: number; seed?: number } = {}): Behavior {
  const rough = opt(el, 'roughness', o.roughness, 0.9);
  const seed = opt(el, 'seed', o.seed, 5);
  const name = opt<string>(el, 'doodle', o.name, 'snowflake') as DoodleName;
  const had = el.innerHTML;
  const draw = (s: number) => void (el.innerHTML = doodleSvg(name, { seed: s, roughness: rough }));
  draw(seed);
  let timer = 0;
  const onEnter = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || reducedMotion()) return;
    clearTimeout(timer);
    let left = 3;
    const step = () => {
      draw(left ? seed + left : seed);
      if (left--) timer = window.setTimeout(step, 90);
    };
    step();
  };
  el.addEventListener('pointerenter', onEnter);
  return {
    destroy() {
      clearTimeout(timer);
      el.removeEventListener('pointerenter', onEnter);
      el.innerHTML = had;
    },
  };
}
