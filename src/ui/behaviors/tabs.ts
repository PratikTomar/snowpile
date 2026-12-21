import { type Behavior, emit, opt } from './util';

export interface TabsOptions {
  /** Index of the tab to open first. Default 0. */
  selected?: number;
  /** Accessible name of the tab list. */
  label?: string;
}

export interface TabsHandle extends Behavior {
  select(i: number): void;
  readonly selected: number;
}

let ids = 0;

/**
 * Knit tabs. Give each panel a `data-tab="Label"` and the tab list is built for
 * you, or bring your own `role="tablist"` markup. Arrow keys, Home and End move
 * between tabs. Fires `wfx:change` with `{ index }`.
 */
export function tabs(el: HTMLElement, o: TabsOptions = {}): TabsHandle {
  let list = el.querySelector<HTMLElement>(':scope > [role="tablist"]');
  const made = !list;
  const panels = Array.from(el.children).filter((c): c is HTMLElement => c.matches('[data-tab],[role="tabpanel"]'));
  if (!list) {
    list = document.createElement('div');
    list.setAttribute('role', 'tablist');
    for (const p of panels) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.textContent = p.dataset.tab ?? '';
      list.appendChild(b);
    }
    el.prepend(list);
  }
  const label = opt(el, 'label', o.label, '');
  if (label) list.setAttribute('aria-label', label);
  const btns = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const uid = `wfx-tabs-${++ids}`;
  btns.forEach((b, i) => {
    const p = panels[i];
    if (!p) return;
    b.id ||= `${uid}-t${i}`;
    p.id ||= `${uid}-p${i}`;
    b.setAttribute('aria-controls', p.id);
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', b.id);
  });
  let cur = -1;
  const select = (i: number, user = false) => {
    if (i === cur || !btns[i]) return;
    cur = i;
    btns.forEach((b, k) => {
      b.setAttribute('aria-selected', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
      if (panels[k]) panels[k].hidden = k !== i;
    });
    if (user) emit(el, 'wfx:change', { index: i });
  };
  const onClick = (e: Event) => {
    const i = btns.indexOf((e.target as Element).closest<HTMLElement>('[role="tab"]')!);
    if (i >= 0) select(i, true);
  };
  const onKey = (e: KeyboardEvent) => {
    const rtl = getComputedStyle(el).direction === 'rtl' ? -1 : 1;
    const n = btns.length;
    const to = { ArrowRight: cur + rtl, ArrowLeft: cur - rtl, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select((to + n) % n, true);
    btns[cur].focus();
  };
  list.addEventListener('click', onClick);
  list.addEventListener('keydown', onKey);
  const first = btns.findIndex((b) => b.getAttribute('aria-selected') === 'true');
  select(opt(el, 'selected', o.selected, Math.max(0, first)));
  return {
    select: (i) => select(i),
    get selected() {
      return cur;
    },
    destroy() {
      list!.removeEventListener('click', onClick);
      list!.removeEventListener('keydown', onKey);
      if (!made) return;
      list!.remove();
      for (const p of panels) p.hidden = false;
    },
  };
}
