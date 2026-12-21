import { ensureStyles } from './inject';
import { type BehaviorName, attached, release, run, use } from './registry';

const HE = (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) as typeof HTMLElement;

/** Element attributes as options: `refreeze="0"` → `{ refreeze: 0 }`, `wipe` → `{ wipe: true }`. */
function attrs(el: Element): Record<string, string | number | boolean> {
  const o: Record<string, string | number | boolean> = {};
  for (const a of Array.from(el.attributes)) {
    if (a.name === 'class' || a.name === 'style' || a.name.startsWith('aria-') || a.name === 'id') continue;
    const k = a.name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    const v = a.value;
    o[k] = v === '' ? true : v === 'false' ? false : v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v;
  }
  return o;
}

const later = (el: Element) => queueMicrotask(() => !el.isConnected && release(el));

/** A light-DOM element that is just its class plus an optional behaviour. */
function surface(cls: string, behavior?: BehaviorName, variant?: string, setup?: (el: HTMLElement) => void) {
  return class extends HE {
    connectedCallback() {
      ensureStyles();
      this.classList.add(cls);
      const v = variant && this.getAttribute(variant);
      if (v) this.classList.add(`${cls}--${v}`);
      setup?.(this);
      if (behavior) use(this, behavior, () => run(behavior, this, attrs(this)));
    }
    disconnectedCallback() {
      later(this);
    }
  };
}

/** A light-DOM wrapper around a native control, so forms and labels keep working. */
function control(cls: string, tag: 'input' | 'progress' | 'button', init: (inner: HTMLElement, host: HTMLElement) => void, behavior?: BehaviorName, watch: string[] = []) {
  return class extends HE {
    static observedAttributes = watch;
    inner: HTMLElement | null = null;
    connectedCallback() {
      ensureStyles();
      let inner = this.querySelector<HTMLElement>(`:scope > ${tag}`);
      if (!inner) {
        inner = document.createElement(tag);
        init(inner, this);
        if (tag === 'button') while (this.firstChild) inner.appendChild(this.firstChild);
        this.appendChild(inner);
      }
      this.inner = inner;
      inner.classList.add(cls);
      if (behavior) use(inner, behavior, () => run(behavior, inner!, attrs(this)));
    }
    attributeChangedCallback(name: string, _old: string | null, v: string | null) {
      if (!this.inner) return;
      if (v === null) this.inner.removeAttribute(name);
      else this.inner.setAttribute(name, v);
      if (name === 'value' && 'value' in this.inner) (this.inner as HTMLInputElement).value = v ?? '';
    }
    disconnectedCallback() {
      if (this.inner) later(this.inner);
    }
  };
}

const copy = (names: string[]) => (inner: HTMLElement, host: HTMLElement) => {
  for (const n of names) {
    const v = host.getAttribute(n);
    if (v !== null) inner.setAttribute(n, v);
  }
  const label = host.getAttribute('label');
  if (label) inner.setAttribute('aria-label', label);
};

const sized = (el: HTMLElement) => {
  const s = el.getAttribute('size');
  if (s) el.style.setProperty('--size', /^\d+$/.test(s) ? `${s}px` : s);
};

/** Register the `<wfx-*>` custom elements (safe to call more than once, and on the server). */
export function defineElements(): void {
  if (typeof customElements === 'undefined') return;
  const defs: Record<string, CustomElementConstructor> = {
    'wfx-glass': surface('wfx-glass', 'glass', 'variant'),
    'wfx-knit': surface('wfx-knit', 'knit'),
    'wfx-ice': surface('wfx-ice', 'ice'),
    'wfx-icy': surface('wfx-icy', 'icy'),
    'wfx-snowcap': surface('wfx-snowcap', 'snowcap'),
    'wfx-lights': surface('wfx-lights', undefined, 'position'),
    'wfx-divider': surface('wfx-divider', undefined, 'variant', (el) => el.setAttribute('role', 'separator')),
    'wfx-gift': surface('wfx-gift', 'gift'),
    'wfx-scratch': surface('wfx-scratch', 'scratch'),
    'wfx-globe': surface('wfx-globe', 'globe', undefined, sized),
    'wfx-tabs': surface('wfx-tabs', 'tabs'),
    'wfx-sketch': surface('wfx-sketch', 'sketch'),
    'wfx-mark': surface('wfx-mark', 'mark', undefined, (el) => el.setAttribute('data-mark', el.getAttribute('type') ?? 'underline')),
    'wfx-doodle': surface('wfx-doodle', 'doodle', undefined, sized),
    'wfx-snowman': surface('wfx-snowman', 'snowman', undefined, sized),
    'wfx-sketch-button': control('wfx-sketch-button', 'button', (b, h) => {
      (b as HTMLButtonElement).type = (h.getAttribute('type') as 'button') || 'button';
      if (h.getAttribute('fill') === 'solid') b.classList.add('wfx-sketch-button--solid');
      copy(['name', 'value', 'disabled'])(b, h);
    }, 'sketch'),
    'wfx-check': control('wfx-check', 'input', (i, h) => {
      (i as HTMLInputElement).type = h.getAttribute('type') === 'radio' ? 'radio' : 'checkbox';
      copy(['name', 'value', 'checked', 'disabled', 'required'])(i, h);
    }),
    'wfx-frozen': control('wfx-frozen', 'button', (b, h) => {
      (b as HTMLButtonElement).type = (h.getAttribute('type') as 'button') || 'button';
      copy(['name', 'value', 'disabled'])(b, h);
    }, 'frozen'),
    'wfx-toggle': control('wfx-toggle', 'input', (i, h) => {
      (i as HTMLInputElement).type = 'checkbox';
      copy(['name', 'value', 'checked', 'disabled', 'required'])(i, h);
    }),
    'wfx-progress': control('wfx-progress', 'progress', copy(['value', 'max']), undefined, ['value', 'max']),
    'wfx-slider': control('wfx-slider', 'input', (i, h) => {
      (i as HTMLInputElement).type = 'range';
      copy(['name', 'min', 'max', 'step', 'value', 'disabled'])(i, h);
    }, 'slider'),
    'wfx-input': control('wfx-input', 'input', copy(['name', 'type', 'value', 'placeholder', 'disabled', 'required', 'autocomplete'])),
  };
  for (const [name, ctor] of Object.entries(defs)) if (!customElements.get(name)) customElements.define(name, ctor);
}

export { attached };
