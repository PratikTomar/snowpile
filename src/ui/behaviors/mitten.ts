import { mittenSvg, svgUrl } from '../gen';
import { type Behavior, opt } from './util';

export interface MittenOptions {
  /** Wool colour. Default a barn red. */
  color?: string;
  cuff?: string;
}

const VARS = [
  ['--wfx-cursor', 'open', '14 3'],
  ['--wfx-cursor-point', 'point', '14 3'],
  ['--wfx-cursor-grab', 'grab', '14 9'],
] as const;

/** Turn the cursor over `el` into a mitten. It is a native CSS cursor, so it never lags. */
export function mitten(el: HTMLElement = document.documentElement, o: MittenOptions = {}): Behavior {
  const color = opt(el, 'color', o.color, '#a93226');
  const cuff = opt(el, 'cuff', o.cuff, '#ffffff');
  const had = el.classList.contains('wfx-mitten');
  el.classList.add('wfx-mitten');
  for (const [v, mode, spot] of VARS) el.style.setProperty(v, `${svgUrl(mittenSvg(mode, color, cuff))} ${spot}`);
  return {
    destroy() {
      for (const [v] of VARS) el.style.removeProperty(v);
      if (!had) el.classList.remove('wfx-mitten');
    },
  };
}
