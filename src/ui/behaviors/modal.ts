import { type GlassHandle, glass } from './glass';
import { type Behavior } from './util';

export interface ModalOptions {
  /** Clicking outside closes it. Default true. */
  dismiss?: boolean;
  /** Grow frost in from the edges while it is open. Default true. */
  frost?: boolean;
}

export interface ModalHandle extends Behavior {
  open(): void;
  close(value?: string): void;
}

/**
 * A frosted `<dialog class="wfx-modal">`. The browser handles focus, Escape
 * and the top layer. Open it with `data-wfx-open="its-id"` on any button,
 * close it with `data-wfx-close` inside.
 */
export function modal(node: HTMLElement, o: ModalOptions = {}): ModalHandle {
  const el = node as HTMLDialogElement;
  let ice: GlassHandle | null = null;
  const open = () => {
    if (!el.open) el.showModal();
  };
  const close = (v?: string) => {
    if (el.open) el.close(v);
  };
  // Follow the `open` attribute, so frost also works when your code calls showModal().
  const sync = () => {
    if (el.open && !ice && o.frost !== false && el.dataset.frost !== 'false') ice = glass(el, { frostEdge: true, wipe: true, reach: 0.16, color: 'rgba(255,255,255,.95)' });
    else if (!el.open && ice) {
      ice.destroy();
      ice = null;
    }
  };
  const mo = new MutationObserver(sync);
  mo.observe(el, { attributes: true, attributeFilter: ['open'] });
  sync();
  const onDoc = (e: Event) => {
    const t = (e.target as Element).closest?.<HTMLElement>('[data-wfx-open]');
    if (t && el.id && t.dataset.wfxOpen === el.id) open();
  };
  let downOutside = false;
  const outside = (e: MouseEvent) => {
    const r = el.getBoundingClientRect();
    return e.target === el && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  };
  const onDown = (e: MouseEvent) => (downOutside = outside(e));
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest('[data-wfx-close]')) close();
    // Both ends outside, so dragging a text selection out of the dialog does not close it.
    else if (o.dismiss !== false && el.dataset.dismiss !== 'false' && downOutside && outside(e)) close();
  };
  document.addEventListener('click', onDoc);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('click', onClick);
  return {
    open,
    close,
    destroy() {
      mo.disconnect();
      ice?.destroy();
      document.removeEventListener('click', onDoc);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('click', onClick);
    },
  };
}
