/** Small DOM helpers shared by the behaviours. */

export interface Behavior {
  destroy(): void;
}

/** Find a direct child with `cls`, or create one. `made` tells the caller to remove it later. */
export function part<K extends keyof HTMLElementTagNameMap>(
  host: Element,
  cls: string,
  tag: K,
  where: 'append' | 'prepend' = 'append',
): { el: HTMLElementTagNameMap[K]; made: boolean } {
  for (const c of Array.from(host.children)) if (c.classList.contains(cls)) return { el: c as HTMLElementTagNameMap[K], made: false };
  const el = document.createElement(tag);
  el.className = cls;
  el.setAttribute('aria-hidden', 'true');
  host[where](el);
  return { el, made: true };
}

/** Read an option from a `data-*` attribute when it was not passed in code. */
export function opt<T extends string | number | boolean>(el: HTMLElement, name: string, given: T | undefined, def: T): T {
  if (given !== undefined) return given;
  const raw = el.dataset[name];
  if (raw === undefined) return def;
  if (typeof def === 'number') {
    const n = Number(raw);
    return (Number.isFinite(n) ? n : def) as T;
  }
  if (typeof def === 'boolean') return (raw !== 'false') as T;
  return raw as T;
}

export const emit = (el: Element, name: string, detail?: unknown) =>
  el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));

/** Size a canvas to CSS px × DPR; returns the context already scaled to CSS px. */
export function fit(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/** Watch an element's size; fires once immediately. */
export function onResize(el: Element, cb: (w: number, h: number) => void): () => void {
  const read = () => cb((el as HTMLElement).clientWidth, (el as HTMLElement).clientHeight);
  if (typeof ResizeObserver === 'undefined') {
    read();
    addEventListener('resize', read);
    return () => removeEventListener('resize', read);
  }
  let first = true;
  const ro = new ResizeObserver(() => {
    first = false;
    read();
  });
  ro.observe(el);
  if (first) read();
  return () => ro.disconnect();
}

/** Seed from an option or attribute, or a stable hash of the element's text. */
export function seedOf(el: HTMLElement, given?: number): number {
  const s = opt(el, 'seed', given, -1);
  if (s >= 0) return s;
  let h = 2166136261;
  const t = (el.textContent || '') + el.className;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}
