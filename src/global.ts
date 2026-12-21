/**
 * Script-tag build. Drop in one line:
 *   <script src="https://unpkg.com/snowpile" data-effects="snow,lights"></script>
 * Attributes: data-effects (comma list: snow, icicles, lights, fire, fireworks, frost, aurora),
 * data-catch (selector snow piles on), data-icicles, data-lights (selectors),
 * data-auto="false" to only expose window.Snowpile.
 */
import * as Snowpile from './index';

export * from './index';

if (typeof document !== 'undefined') {
  const script = document.currentScript as HTMLScriptElement | null;
  const d = script?.dataset ?? {};
  if (d.auto !== 'false') {
    const start = () => {
      const fx = (d.effects ?? 'snow').split(',').map((s) => s.trim().toLowerCase());
      const has = (k: string) => fx.includes(k);
      const opts: Snowpile.WinterOptions = {
        snow: has('snow') && { accumulate: d.catch || undefined, ground: d.ground === 'true' },
        icicles: has('icicles') && { target: d.icicles || undefined },
        lights: has('lights') && { target: d.lights || undefined },
        fire: has('fire') && {},
        fireworks: has('fireworks') && { auto: Number(d.auto) || 0 },
        frost: has('frost') && {},
        aurora: has('aurora') && {},
      };
      (window as unknown as { snowpile: Snowpile.WinterHandle }).snowpile = Snowpile.winter(opts);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
}
