import type { Behavior } from './util';

/** Keeps `--p` on a `.wfx-slider` in step with its value, so WebKit can paint the filled part. */
export function slider(el: HTMLElement): Behavior {
  const input = el as HTMLInputElement;
  const sync = () => {
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const p = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--p', `${p}%`);
  };
  sync();
  input.addEventListener('input', sync);
  input.addEventListener('change', sync);
  return {
    destroy() {
      input.removeEventListener('input', sync);
      input.removeEventListener('change', sync);
    },
  };
}
