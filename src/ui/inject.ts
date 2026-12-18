import { isBrowser } from '../web/stage';
import { cssText } from './styles';

/**
 * Add the Winter UI stylesheet to the page once. Skipped when `snowpile/ui.css`
 * is already loaded (detected through the `--wfx-ui` custom property). It is
 * prepended to <head> so your own CSS wins any tie.
 */
export function ensureStyles(doc?: Document): void {
  if (!isBrowser()) return;
  const d = doc ?? document;
  if (d.querySelector('style[data-wfx-ui]')) return;
  if (getComputedStyle(d.documentElement).getPropertyValue('--wfx-ui').trim()) return;
  const s = d.createElement('style');
  s.setAttribute('data-wfx-ui', '');
  s.textContent = cssText();
  d.head.prepend(s);
}
