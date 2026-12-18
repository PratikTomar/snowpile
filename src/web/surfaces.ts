/** Anything that can name page elements. */
export type Target = string | Element | ArrayLike<Element> | (() => Element[] | ArrayLike<Element>) | null | undefined;

/** How a surface is measured: the text lines inside it, or its border box. */
export type Fit = 'auto' | 'text' | 'box';

export function resolve(target: Target): Element[] {
  if (!target) return [];
  if (typeof target === 'string') return Array.from(document.querySelectorAll(target));
  if (typeof target === 'function') return Array.from(target());
  if (target instanceof Element) return [target];
  return Array.from(target);
}

/** One flat edge on screen, in viewport px. */
export interface Surface {
  el: Element;
  /** Line index within the element (text fit) or 0. */
  line: number;
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

const TEXTY = /^(H[1-6]|P|SPAN|A|LABEL|LI|STRONG|EM|B|SMALL|BLOCKQUOTE|FIGCAPTION|DT|DD|CODE)$/;

interface Entry {
  el: Element;
  /** Line boxes relative to the element's border box. */
  lines: { dx: number; dy: number; w: number; h: number }[];
  dirty: boolean;
}

let measureCtx: CanvasRenderingContext2D | null = null;
/** Space between the top of a text line box and the top of its capital letters. */
function capInset(el: Element): number {
  const cs = getComputedStyle(el);
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return 0;
  measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = measureCtx.measureText('H');
  const inset = (m.fontBoundingBoxAscent ?? 0) - m.actualBoundingBoxAscent;
  return Number.isFinite(inset) && inset > 0 ? inset : parseFloat(cs.fontSize) * 0.18;
}

/**
 * Live list of surfaces for a target. Line geometry is measured only when
 * something changed (resize, mutation, font load); positions are refreshed
 * each frame with one getBoundingClientRect per element, so snow rides along
 * with scrolling, sticky headers and CSS transitions.
 */
export class SurfaceSet {
  private entries: Entry[] = [];
  private stale = true;
  private ro?: ResizeObserver;
  private mo?: MutationObserver;
  private onResize = () => this.invalidate();
  readonly list: Surface[] = [];

  constructor(
    private target: Target,
    private fit: Fit = 'auto',
  ) {
    if (typeof ResizeObserver !== 'undefined') this.ro = new ResizeObserver(this.onResize);
    if (typeof target === 'string' && typeof MutationObserver !== 'undefined') {
      let t = 0;
      this.mo = new MutationObserver(() => {
        clearTimeout(t);
        t = window.setTimeout(() => (this.stale = true), 120);
      });
      this.mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    window.addEventListener('resize', this.onResize);
    document.fonts?.ready.then(this.onResize);
  }

  invalidate() {
    for (const e of this.entries) e.dirty = true;
  }

  private sync() {
    const els = resolve(this.target);
    const old = new Map(this.entries.map((e) => [e.el, e]));
    this.ro?.disconnect();
    this.entries = els.map((el) => {
      this.ro?.observe(el);
      return old.get(el) ?? { el, lines: [], dirty: true };
    });
    this.stale = false;
  }

  private measure(e: Entry) {
    e.dirty = false;
    const box = e.el.getBoundingClientRect();
    const useText = this.fit === 'text' || (this.fit === 'auto' && TEXTY.test(e.el.tagName));
    if (!useText) {
      e.lines = [{ dx: 0, dy: 0, w: box.width, h: box.height }];
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(e.el);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
    rects.sort((a, b) => a.top - b.top);
    const lines: { l: number; r: number; t: number; b: number }[] = [];
    for (const r of rects) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(r.top - last.t) < r.height * 0.5) {
        last.l = Math.min(last.l, r.left);
        last.r = Math.max(last.r, r.right);
        last.b = Math.max(last.b, r.bottom);
      } else lines.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
    }
    const inset = lines.length ? capInset(e.el) : 0;
    e.lines = lines.length
      ? lines.map((l) => ({ dx: l.l - box.left, dy: l.t - box.top + inset, w: l.r - l.l, h: l.b - l.t - inset }))
      : [{ dx: 0, dy: 0, w: box.width, h: box.height }];
  }

  /** Refresh and return the current surfaces. */
  update(vw: number, vh: number): Surface[] {
    if (this.stale) this.sync();
    const list = this.list;
    list.length = 0;
    for (const e of this.entries) {
      if (!e.el.isConnected) {
        this.stale = true;
        continue;
      }
      if (e.dirty) this.measure(e);
      const box = e.el.getBoundingClientRect();
      e.lines.forEach((l, line) => {
        const x = box.left + l.dx;
        const y = box.top + l.dy;
        list.push({
          el: e.el,
          line,
          x,
          y,
          w: l.w,
          h: l.h,
          visible: box.width > 0 && y > -80 && y < vh + 80 && x + l.w > 0 && x < vw,
        });
      });
    }
    return list;
  }

  destroy() {
    this.ro?.disconnect();
    this.mo?.disconnect();
    window.removeEventListener('resize', this.onResize);
    this.entries = [];
  }
}
