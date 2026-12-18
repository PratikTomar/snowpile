import { type Remaining, formatRemaining, nextNewYear, timeUntil } from '../../sims/countdown';
import { isBrowser } from '../stage';
import { type Target, resolve } from '../surfaces';
import { type FireworksHandle, type FireworksOptions, fireworks } from './fireworks';

export interface CountdownOptions {
  /** Element(s) whose text shows the time left. Optional: you can use `onTick` instead. */
  target?: Target;
  /** Default: next local midnight on 1 January. */
  to?: Date | string | number;
  format?: (r: Remaining) => string;
  /** Text shown at zero. Default `Happy New Year!` (or `Happy <year>!` for New Year). */
  message?: string;
  onTick?: (r: Remaining) => void;
  onZero?: () => void;
  /** Launch a fireworks finale at zero. Default true. */
  fireworks?: boolean | FireworksOptions;
  /** Finale length in seconds. Default 10. */
  finale?: number;
}

export interface CountdownHandle {
  remaining(): Remaining;
  destroy(): void;
}

/** Live countdown (to New Year by default) that ends in fireworks. */
export function countdown(opts: CountdownOptions = {}): CountdownHandle {
  const target = opts.to !== undefined ? new Date(opts.to) : nextNewYear();
  const remaining = () => timeUntil(target);
  if (!isBrowser()) return { remaining, destroy() {} };
  const els = resolve(opts.target ?? null);
  const fmt = opts.format ?? formatRemaining;
  const message = opts.message ?? (opts.to === undefined ? `Happy ${target.getFullYear()}!` : 'Happy New Year!');
  let done = false;
  let fx: FireworksHandle | null = null;

  const tick = () => {
    const r = remaining();
    opts.onTick?.(r);
    if (r.total <= 0) {
      if (done) return;
      done = true;
      for (const el of els) {
        el.textContent = message;
        el.setAttribute('data-winter-done', '');
      }
      if (opts.fireworks !== false) {
        fx = fireworks(typeof opts.fireworks === 'object' ? opts.fireworks : {});
        fx.finale(opts.finale ?? 10);
      }
      opts.onZero?.();
      window.dispatchEvent(new CustomEvent('snowpile:zero', { detail: { target } }));
      return;
    }
    const text = fmt(r);
    for (const el of els) if (el.textContent !== text) el.textContent = text;
  };

  tick();
  const id = window.setInterval(tick, 250);
  return {
    remaining,
    destroy() {
      clearInterval(id);
      fx?.destroy();
    },
  };
}
