/**
 * Script-tag build. Drop in one line:
 *   <script src="https://unpkg.com/winterfx" data-effects="snow,lights"></script>
 * Attributes: data-effects (comma list: snow, icicles, lights, fire, fireworks, frost),
 * data-catch (selector snow piles on), data-icicles, data-lights (selectors),
 * data-auto="false" to only expose window.WinterFX.
 */
import * as WinterFX from './index';

export * from './index';

if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null;
  const d = script?.dataset ?? {};
  if (d.auto !== 'false') {
    const start = () => {
      const fx = (d.effects ?? 'snow').split(',').map((s) => s.trim().toLowerCase());
      const has = (k: string) => fx.includes(k);
      const opts: WinterFX.WinterOptions = {
        snow: has('snow') && { accumulate: d.catch || undefined, ground: d.ground === 'true' },
        icicles: has('icicles') && { target: d.icicles || undefined },
        lights: has('lights') && { target: d.lights || undefined },
        fire: has('fire') && {},
        fireworks: has('fireworks') && { auto: Number(d.auto) || 0 },
        frost: has('frost') && {},
      };
      (window as unknown as { winterfx: WinterFX.WinterHandle }).winterfx = WinterFX.winter(opts);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
}
