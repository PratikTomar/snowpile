import { icicleSvg, snowcapSvg, svgUrl } from '../gen';
import { type Behavior, onResize, opt, seedOf } from './util';

export interface IcyOptions {
  /** Icicle length in px. Default 26. */
  length?: number;
  seed?: number;
}

/** Give a `.wfx-icy` element its own non-repeating row of icicles, sized to its width. */
export function icy(el: HTMLElement, o: IcyOptions = {}): Behavior {
  const len = opt(el, 'length', o.length, 26);
  const seed = seedOf(el, o.seed);
  let last = -1;
  el.style.setProperty('--wfx-icicle-h', `${len}px`);
  const stop = onResize(el, (w) => {
    const iw = Math.max(10, Math.round(w - 24));
    if (Math.abs(iw - last) < 8) return;
    last = iw;
    el.style.setProperty('--wfx-icicles', svgUrl(icicleSvg(iw, len, seed)));
    el.style.setProperty('--wfx-icicles-size', '100% 100%');
    el.style.setProperty('--wfx-icicles-repeat', 'no-repeat');
  });
  return {
    destroy() {
      stop();
      for (const p of ['--wfx-icicle-h', '--wfx-icicles', '--wfx-icicles-size', '--wfx-icicles-repeat']) el.style.removeProperty(p);
    },
  };
}

export interface SnowcapOptions {
  /** Cap height in px. Default 18. */
  depth?: number;
  seed?: number;
}

/** Give a `.wfx-snowcap` element a one-off lumpy cap shaped to its width. */
export function snowcap(el: HTMLElement, o: SnowcapOptions = {}): Behavior {
  const depth = opt(el, 'depth', o.depth, 18);
  const seed = seedOf(el, o.seed);
  let last = -1;
  el.style.setProperty('--wfx-cap-h', `${depth}px`);
  const stop = onResize(el, (w) => {
    const cw = Math.round(w + 8);
    if (Math.abs(cw - last) < 8) return;
    last = cw;
    el.style.setProperty('--wfx-cap', svgUrl(snowcapSvg(cw, depth, seed)));
    el.style.setProperty('--wfx-cap-size', '100% 100%');
    el.style.setProperty('--wfx-cap-repeat', 'no-repeat');
  });
  return {
    destroy() {
      stop();
      for (const p of ['--wfx-cap-h', '--wfx-cap', '--wfx-cap-size', '--wfx-cap-repeat']) el.style.removeProperty(p);
    },
  };
}
