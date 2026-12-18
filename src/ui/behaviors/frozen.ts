import { type Rng, createRng, range } from '../../core/rng';
import { crackPaths } from '../gen';
import { reducedMotion } from '../ticker';
import { type Behavior, emit, opt, part, seedOf } from './util';

export interface FrozenOptions {
  /** Presses before the ice shatters. Default 3. */
  hits?: number;
  /** Milliseconds before the button freezes over again. Default 4000; 0 = never. */
  refreeze?: number;
  seed?: number;
}

export interface FrozenHandle extends Behavior {
  /** Shatter the ice now. */
  shatter(): void;
  /** Melt the ice quietly (no shards). */
  thaw(): void;
  /** Freeze over again. */
  freeze(): void;
}

const SVG = 'http://www.w3.org/2000/svg';

/**
 * A button coated in ice: every press cracks it from the click point, and the
 * last press shatters it into falling shards. Fires `wfx:crack` and `wfx:shatter`.
 */
export function frozen(el: HTMLElement, o: FrozenOptions = {}): FrozenHandle {
  const max = Math.max(1, opt(el, 'hits', o.hits, 3));
  const refreeze = opt(el, 'refreeze', o.refreeze, 4000);
  const rng: Rng = createRng(seedOf(el, o.seed));
  const { el: fx, made } = part(el, 'wfx-frozen__fx', 'span');
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'wfx-frozen__cracks');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'rgba(30,90,150,.62)');
  svg.setAttribute('stroke-linecap', 'round');
  fx.appendChild(svg);
  let hits = 0;
  let timer = 0;

  const freeze = () => {
    clearTimeout(timer);
    hits = 0;
    svg.replaceChildren();
    fx.querySelectorAll('.wfx-frozen__shard').forEach((s) => s.remove());
    el.classList.remove('is-shattered', 'is-thawed');
    el.style.removeProperty('--wfx-frost-amt');
  };
  const later = () => {
    clearTimeout(timer);
    if (refreeze > 0) timer = window.setTimeout(freeze, refreeze);
  };

  const shatter = () => {
    if (el.classList.contains('is-shattered')) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    svg.replaceChildren();
    if (!reducedMotion()) {
      for (let i = 0; i < 16; i++) {
        const s = document.createElement('span');
        s.className = 'wfx-frozen__shard';
        const size = range(rng, 7, 16);
        const x = range(rng, 0, w - size);
        const y = range(rng, 0, h - size);
        const pts = Array.from({ length: 3 + (rng() < 0.4 ? 1 : 0) }, () => `${Math.round(rng() * 100)}% ${Math.round(rng() * 100)}%`);
        Object.assign(s.style, {
          left: `${x}px`,
          top: `${y}px`,
          width: `${size}px`,
          height: `${size}px`,
          clipPath: `polygon(${pts.join(',')})`,
          animationDelay: `${Math.round(rng() * 80)}ms`,
        });
        s.style.setProperty('--dx', `${Math.round((x - w / 2) * range(rng, 0.4, 1.1))}px`);
        s.style.setProperty('--up', `${-Math.round(range(rng, 8, 30))}px`);
        s.style.setProperty('--r', `${Math.round(range(rng, -260, 260))}deg`);
        s.addEventListener('animationend', () => s.remove());
        fx.appendChild(s);
      }
    }
    el.classList.add('is-shattered');
    emit(el, 'wfx:shatter');
    later();
  };

  const onClick = (e: MouseEvent) => {
    if (el.classList.contains('is-shattered') || el.classList.contains('is-thawed')) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const b = el.getBoundingClientRect();
    // Keyboard clicks have no position: crack from the centre.
    const x = e.detail ? e.clientX - b.left : w / 2;
    const y = e.detail ? e.clientY - b.top : h / 2;
    hits++;
    if (hits >= max) return shatter();
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    for (const c of crackPaths(rng, x, y, w, h, 3 + hits * 2)) {
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('d', c.d);
      p.setAttribute('stroke-width', String(c.width));
      svg.appendChild(p);
    }
    el.style.setProperty('--wfx-frost-amt', String(1 - (hits / max) * 0.25));
    if (!reducedMotion()) el.animate?.([{ translate: '0' }, { translate: '-2px 0' }, { translate: '2px 0' }, { translate: '0' }], { duration: 160 });
    emit(el, 'wfx:crack', { hits });
  };
  el.addEventListener('click', onClick);

  return {
    shatter,
    thaw() {
      svg.replaceChildren();
      el.classList.add('is-thawed');
      later();
    },
    freeze,
    destroy() {
      clearTimeout(timer);
      el.removeEventListener('click', onClick);
      el.classList.remove('is-shattered', 'is-thawed');
      el.style.removeProperty('--wfx-frost-amt');
      if (made) fx.remove();
      else svg.remove();
    },
  };
}
