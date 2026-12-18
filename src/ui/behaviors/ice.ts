import type { Behavior } from './util';

/** Moves the specular highlight of a `.wfx-ice` slab with the pointer. */
export function ice(el: HTMLElement): Behavior {
  const move = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - b.left}px`);
    el.style.setProperty('--my', `${e.clientY - b.top}px`);
  };
  const leave = () => {
    el.style.removeProperty('--mx');
    el.style.removeProperty('--my');
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  return {
    destroy() {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      leave();
    },
  };
}
