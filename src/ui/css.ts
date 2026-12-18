/**
 * A tiny CSS-in-JS serializer. The same objects feed `ui.css`, the runtime
 * style injection and the Tailwind plugin (which reads this shape natively).
 *
 * - keys are selectors, at-rules or properties (camelCase or --custom)
 * - nested selectors use `&` for the parent; without `&` they are descendants
 * - `@media` / `@supports` nest inside rules; `@keyframes` live at the top
 * - an array value emits the property once per entry (fallbacks)
 */
export type CSSValue = string | number;
export interface CSSObject {
  [key: string]: CSSValue | CSSValue[] | CSSObject;
}

const isObj = (v: unknown): v is CSSObject => typeof v === 'object' && v !== null && !Array.isArray(v);
const prop = (k: string) => (k.startsWith('--') ? k : k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));
const decls = (k: string, v: CSSValue | CSSValue[]) => (Array.isArray(v) ? v : [v]).map((x) => `${prop(k)}:${x}`);

/** Split a selector list on top-level commas (ignores commas inside parentheses). */
function split(sel: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of sel) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function combine(parent: string, child: string): string {
  const ps = split(parent);
  return split(child)
    .flatMap((c) => ps.map((p) => (c.includes('&') ? c.replace(/&/g, p) : `${p} ${c}`)))
    .join(',');
}

const wrap = (at: string[], body: string) => at.reduceRight((inner, a) => `${a}{${inner}}`, body);

type Leaf = Record<string, CSSValue | CSSValue[]>;
type Emit = (kind: 'rule' | 'keyframes', at: string[], sel: string, body: Leaf | CSSObject) => void;

/** Walk nested rules, emitting flat (selector, declarations) pairs inside their at-rules. */
function walk(root: CSSObject, emit: Emit) {
  const go = (sel: string | null, obj: CSSObject, at: string[]) => {
    const own: Leaf = {};
    let has = false;
    const nested: [string, CSSObject][] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (isObj(v)) nested.push([k, v]);
      else if (sel) {
        own[k] = v;
        has = true;
      }
    }
    if (sel && has) emit('rule', at, sel, own);
    for (const [k, v] of nested) {
      if (k.startsWith('@keyframes') || k.startsWith('@font-face')) emit('keyframes', at, k, v);
      else if (k.startsWith('@')) go(sel, v, [...at, k]);
      else go(sel ? combine(sel, k) : k, v, at);
    }
  };
  go(null, root, []);
}

const body = (d: Leaf) => Object.entries(d).flatMap(([k, v]) => decls(k, v)).join(';');

export function toCss(root: CSSObject): string {
  const out: string[] = [];
  walk(root, (kind, at, sel, b) => {
    const inner =
      kind === 'rule'
        ? `${sel}{${body(b as Leaf)}}`
        : `${sel}{${Object.entries(b).map(([f, d]) => `${f}{${body(d as Leaf)}}`).join('')}}`;
    out.push(wrap(at, inner));
  });
  return out.join('\n');
}

/**
 * The same rules with nesting resolved: top-level selectors (and at-rules
 * holding top-level selectors). Safe for any CSS-in-JS consumer, including
 * Tailwind v3 and v4 plugins.
 */
export function flatten(root: CSSObject): CSSObject {
  const out: CSSObject = {};
  walk(root, (_kind, at, sel, b) => {
    let target = out;
    for (const a of at) target = (target[a] ??= {}) as CSSObject;
    const prev = target[sel];
    target[sel] = isObj(prev) ? { ...prev, ...b } : (b as CSSObject);
  });
  return out;
}

/**
 * Regroup rules under their leading class, with the rest of each selector
 * nested as `&…` and at-rules nested inside. This is the shape Tailwind v4
 * requires from `addComponents` / `addUtilities` (one class per top-level
 * key), and v3 accepts it too. Rules that do not start with a class (element
 * selectors, :root) and keyframes come back in `other`, for `addBase`.
 */
export function group(root: CSSObject): { classes: CSSObject; other: CSSObject } {
  const classes: CSSObject = {};
  const other: CSSObject = {};
  walk(root, (kind, at, sel, b) => {
    const parts = kind === 'rule' ? split(sel) : [sel];
    for (const s of parts) {
      const m = kind === 'rule' ? /^\.(-?[_a-zA-Z][\w-]*)/.exec(s) : null;
      let target: CSSObject;
      let key: string | null;
      if (m) {
        target = (classes[m[0]] ??= {}) as CSSObject;
        key = s.length > m[0].length ? `&${s.slice(m[0].length)}` : null;
      } else {
        target = other;
        key = s;
      }
      for (const a of at) target = (target[a] ??= {}) as CSSObject;
      if (key === null) Object.assign(target, b);
      else target[key] = { ...((target[key] as CSSObject) ?? {}), ...(b as CSSObject) };
    }
  });
  return { classes, other };
}
