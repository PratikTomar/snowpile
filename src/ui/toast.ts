import { isBrowser } from '../web/stage';
import { snowcapSvg, svgUrl } from './gen';
import { ensureStyles } from './inject';

export interface ToastOptions {
  /** How long it stays, in ms. 0 keeps it until dismissed. Default 4000. */
  duration?: number;
  /** One optional button. */
  action?: { label: string; onClick: () => void };
}

export interface ToastHandle {
  close(): void;
}

let region: HTMLElement | null = null;

/** Show a small snow-capped message at the bottom of the window. Hovering or focusing it stops the clock. */
export function toast(message: string, o: ToastOptions = {}): ToastHandle {
  if (!isBrowser()) return { close() {} };
  ensureStyles();
  if (!region?.isConnected) {
    region = document.createElement('div');
    region.className = 'wfx-toasts';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    if ('popover' in region) region.popover = 'manual';
    document.body.appendChild(region);
  }
  // Re-enter the top layer, so it also shows above an open dialog.
  if (region.popover) {
    if (region.matches(':popover-open')) region.hidePopover();
    region.showPopover();
  }
  const t = document.createElement('div');
  t.className = 'wfx-toast';
  const text = document.createElement('span');
  text.textContent = message;
  t.appendChild(text);
  let timer = 0;
  let gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    t.classList.add('is-leaving');
    setTimeout(() => {
      t.remove();
      if (region && !region.childElementCount) {
        region.remove();
        region = null;
      }
    }, 220);
  };
  if (o.action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = o.action.label;
    b.addEventListener('click', () => {
      o.action!.onClick();
      close();
    });
    t.appendChild(b);
  }
  const start = () => {
    clearTimeout(timer);
    const ms = o.duration ?? 4000;
    if (ms > 0 && !gone) timer = window.setTimeout(close, ms);
  };
  const hold = () => clearTimeout(timer);
  t.addEventListener('pointerenter', hold);
  t.addEventListener('pointerleave', start);
  t.addEventListener('focusin', hold);
  t.addEventListener('focusout', start);
  region.appendChild(t);
  const w = t.offsetWidth + 8;
  t.style.setProperty('--wfx-cap', svgUrl(snowcapSvg(w, 14, w + message.length)));
  start();
  return { close };
}
