import { isBrowser } from '../web/stage';
import { BEHAVIORS, type BehaviorName, release, run, use } from './registry';
import { ensureStyles } from './inject';

export interface EnhanceOptions {
  /** Keep watching for added and removed elements. Default true. */
  observe?: boolean;
  /** Inject the stylesheet if `ui.css` is not loaded. Default true. */
  styles?: boolean;
}

export interface EnhanceHandle {
  /** Scan again (after you add markup with observe: false). */
  refresh(): void;
  destroy(): void;
}

const names = Object.keys(BEHAVIORS) as BehaviorName[];

function scan(root: ParentNode, seen: Set<Element>) {
  for (const n of names) {
    const { sel } = BEHAVIORS[n];
    const list: Element[] = [];
    if (root instanceof Element && root.matches(sel)) list.push(root);
    list.push(...Array.from(root.querySelectorAll(sel)));
    for (const el of list) {
      seen.add(el);
      use(el, n, () => run(n, el as HTMLElement));
    }
  }
}

/**
 * Bring every `.wfx-*` component under `root` to life, and keep doing so as
 * markup comes and goes. CSS-only components need no JS; this adds the live
 * parts (frost growth, cracks, scratch, gift, snow globe…).
 */
export function enhance(root: ParentNode = isBrowser() ? document : (null as unknown as ParentNode), o: EnhanceOptions = {}): EnhanceHandle {
  if (!isBrowser() || !root) return { refresh() {}, destroy() {} };
  if (o.styles !== false) ensureStyles();
  const seen = new Set<Element>();
  scan(root, seen);
  let mo: MutationObserver | null = null;
  if (o.observe !== false) {
    mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((n) => n instanceof Element && scan(n, seen));
        r.removedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          // Moved, not removed? Then keep it.
          queueMicrotask(() => {
            for (const el of [n, ...Array.from(n.querySelectorAll('*'))]) {
              if (!seen.has(el) || el.isConnected) continue;
              seen.delete(el);
              release(el);
            }
          });
        });
      }
    });
    mo.observe(root as Node, { childList: true, subtree: true });
  }
  return {
    refresh: () => scan(root, seen),
    destroy() {
      mo?.disconnect();
      for (const el of seen) release(el);
      seen.clear();
    },
  };
}
