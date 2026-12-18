import { type SweaterPalette, SWEATER_PALETTES, inkFor, knit as knitChart, resolvePalette } from '../../sims/sweater';
import { drawKnit } from '../../web/effects/sweater';
import { type Behavior, opt, seedOf } from './util';

export interface KnitOptions {
  palette?: keyof typeof SWEATER_PALETTES | SweaterPalette;
  /** `plain` stitches (default) or a full `fairisle` sweater chart. */
  pattern?: 'plain' | 'fairisle';
  /** Stitch size in CSS px. Default 7. */
  stitch?: number;
  /** Text knitted into a fair-isle pattern. */
  text?: string;
  seed?: number;
}

const cache = new Map<string, { url: string; w: number; h: number }>();

/** A knitted texture as a data URL, cached by its options. */
export function knitTexture(palette: SweaterPalette, pattern: 'plain' | 'fairisle', stitch: number, seed: number, text = '') {
  const key = [palette.join(), pattern, stitch, seed, text].join('|');
  let t = cache.get(key);
  if (t) return t;
  const chart = pattern === 'fairisle' ? knitChart({ palette, seed, text }) : { w: 4, h: 4, cells: new Uint8Array(16), palette };
  const sh = stitch * 1.1;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.width = Math.ceil(chart.w * stitch * dpr);
  c.height = Math.ceil(chart.h * sh * dpr);
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  drawKnit(ctx, chart, stitch);
  t = { url: c.toDataURL('image/png'), w: chart.w * stitch, h: chart.h * sh };
  cache.set(key, t);
  return t;
}

const PROPS = ['--wfx-knit-url', '--wfx-knit-size', '--wfx-knit-bg', '--wfx-knit-main', '--wfx-ink'];

/** Paint a real knitted texture onto a `.wfx-knit` element. */
export function knit(el: HTMLElement, o: KnitOptions = {}): Behavior & { update(o: KnitOptions): void } {
  let cur = o;
  const apply = () => {
    const p = resolvePalette(cur.palette ?? (el.dataset.palette as keyof typeof SWEATER_PALETTES | undefined));
    const pattern = opt(el, 'pattern', cur.pattern, 'plain') === 'fairisle' ? 'fairisle' : 'plain';
    const t = knitTexture(p, pattern, opt(el, 'stitch', cur.stitch, 7), seedOf(el, cur.seed), opt(el, 'text', cur.text, ''));
    const s = el.style;
    s.setProperty('--wfx-knit-url', `url(${t.url})`);
    s.setProperty('--wfx-knit-size', `${t.w}px ${t.h}px`);
    s.setProperty('--wfx-knit-bg', p[0]);
    s.setProperty('--wfx-knit-main', p[1]);
    s.setProperty('--wfx-ink', inkFor(p));
    el.classList.toggle('wfx-knit--fairisle', pattern === 'fairisle');
  };
  apply();
  return {
    update(next) {
      cur = { ...cur, ...next };
      apply();
    },
    destroy() {
      for (const p of PROPS) el.style.removeProperty(p);
      el.classList.remove('wfx-knit--fairisle');
    },
  };
}
