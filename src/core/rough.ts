/**
 * Hand-drawn shapes: a small, seeded sketch engine inspired by Rough.js
 * (https://roughjs.com, MIT), written from scratch so snowpile stays free of
 * dependencies. No DOM: everything returns SVG path data or markup, so it
 * also runs on the server.
 */
import { type Rng, createRng, range } from './rng';

export type Point = [number, number];
export type RoughFill = 'none' | 'solid' | 'hachure' | 'cross' | 'zigzag' | 'dots';

export interface RoughOptions {
  /** How shaky the hand is. 0 is a ruler, 1 is natural, 3 is a bumpy sleigh. Default 1. */
  roughness?: number;
  /** How much long lines bend. Default 1. */
  bowing?: number;
  fill?: RoughFill;
  /** Space between fill lines. Default 7. */
  gap?: number;
  /** Fill line angle in degrees. Default -41. */
  angle?: number;
  /** Pen passes over each line. Default 2. */
  passes?: number;
}

export interface Drawing {
  /** The exact, clean outline. Use it as a background so shapes hide what is behind them. */
  shape: string;
  /** The pen strokes. */
  stroke: string;
  /** The shading strokes (empty for `none` and `solid`). */
  fill: string;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const xy = (x: number, y: number) => `${r1(x)} ${r1(y)}`;
const RAD = Math.PI / 180;

/** One shaky pen line, as path data. */
export function roughLine(rng: Rng, x1: number, y1: number, x2: number, y2: number, o: RoughOptions = {}): string {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const k = (o.roughness ?? 1) * Math.min(1.6, 0.35 + len / 180);
  const j = () => range(rng, -k, k);
  const nx = len ? (y2 - y1) / len : 0;
  const ny = len ? -(x2 - x1) / len : 0;
  let d = '';
  for (let p = 0; p < (o.passes ?? 2); p++) {
    const bend = (o.bowing ?? 1) * (o.roughness ?? 1) * range(rng, -1, 1) * Math.min(5, len / 90);
    const a = range(rng, 0.25, 0.45);
    const b = range(rng, 0.55, 0.75);
    const at = (t: number) => xy(x1 + (x2 - x1) * t + nx * bend + j() * 0.5, y1 + (y2 - y1) * t + ny * bend + j() * 0.5);
    d += `M${xy(x1 + j(), y1 + j())}C${at(a)} ${at(b)} ${xy(x2 + j(), y2 + j())}`;
  }
  return d;
}

/** A smooth curve through points (Catmull-Rom), as path data. */
function smooth(pts: Point[]): string {
  let d = `M${xy(...pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += `C${xy(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${xy(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${xy(...p2)}`;
  }
  return d;
}

/** A loose curve through points. */
export function roughCurve(rng: Rng, pts: Point[], o: RoughOptions = {}): string {
  const k = (o.roughness ?? 1) * 0.9;
  let d = '';
  for (let p = 0; p < (o.passes ?? 2); p++) d += smooth(pts.map(([x, y]) => [x + range(rng, -k, k), y + range(rng, -k, k)]));
  return d;
}

/** Shade a polygon with straight lines. Returns line segments that stay inside it. */
export function hachure(pts: Point[], gap = 7, angle = -41): [number, number, number, number][] {
  const c = Math.cos(angle * RAD);
  const s = Math.sin(angle * RAD);
  const rot = pts.map(([x, y]): Point => [x * c + y * s, y * c - x * s]);
  const ys = rot.map((p) => p[1]);
  const max = Math.max(...ys);
  const out: [number, number, number, number][] = [];
  for (let y = Math.min(...ys) + gap / 2; y < max; y += gap) {
    const hits: number[] = [];
    rot.forEach(([ax, ay], i) => {
      const [bx, by] = rot[(i + 1) % rot.length];
      if (ay <= y !== by <= y) hits.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    });
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const [a, b] = [hits[i], hits[i + 1]];
      out.push([a * c - y * s, a * s + y * c, b * c - y * s, b * s + y * c]);
    }
  }
  return out;
}

function shade(rng: Rng, pts: Point[], o: RoughOptions): string {
  const { fill = 'none', gap = 7, angle = -41, roughness = 1 } = o;
  if (fill === 'none' || fill === 'solid') return '';
  const pen = { roughness: roughness * 0.7, bowing: 0.5, passes: 1 };
  const segs = hachure(pts, gap, angle);
  let d = '';
  if (fill === 'dots') {
    for (const [x1, y1, x2, y2] of segs) {
      const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / gap);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        d += `M${xy(x1 + (x2 - x1) * t + range(rng, -1, 1), y1 + (y2 - y1) * t + range(rng, -1, 1))}h.1`;
      }
    }
    return d;
  }
  segs.forEach(([x1, y1, x2, y2], i) => {
    d += roughLine(rng, x1, y1, x2, y2, pen);
    const n = segs[i + 1];
    // Join neighbouring lines only; a concave shape can have gaps between them.
    if (fill === 'zigzag' && n && Math.hypot(n[0] - x2, n[1] - y2) < gap * 6) d += roughLine(rng, x2, y2, n[0], n[1], pen);
  });
  if (fill === 'cross') for (const [x1, y1, x2, y2] of hachure(pts, gap, angle + 90)) d += roughLine(rng, x1, y1, x2, y2, pen);
  return d;
}

export function roughPolygon(rng: Rng, pts: Point[], o: RoughOptions = {}): Drawing {
  const fill = shade(rng, pts, o);
  let stroke = '';
  pts.forEach(([x, y], i) => {
    const [x2, y2] = pts[(i + 1) % pts.length];
    stroke += roughLine(rng, x, y, x2, y2, o);
  });
  return { shape: `M${pts.map((p) => xy(...p)).join('L')}Z`, stroke, fill };
}

/** A rectangle with optional rounded corners. */
export function roughRect(rng: Rng, x: number, y: number, w: number, h: number, o: RoughOptions & { radius?: number } = {}): Drawing {
  const r = Math.max(0, Math.min(o.radius ?? 0, w / 2, h / 2));
  if (r < 1) return roughPolygon(rng, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o);
  const pts: Point[] = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 4; i++) pts.push([cx + Math.cos((from + i * 22.5) * RAD) * r, cy + Math.sin((from + i * 22.5) * RAD) * r]);
  };
  corner(x + w - r, y + r, -90);
  corner(x + w - r, y + h - r, 0);
  corner(x + r, y + h - r, 90);
  corner(x + r, y + r, 180);
  let stroke = '';
  for (let i = 0; i < 4; i++) {
    const c = pts.slice(i * 5, i * 5 + 5);
    const next = pts[(i * 5 + 5) % 20];
    stroke += roughCurve(rng, c, o);
    if (Math.hypot(next[0] - c[4][0], next[1] - c[4][1]) > 1) stroke += roughLine(rng, ...c[4], ...next, o);
  }
  return { shape: `M${pts.map((p) => xy(...p)).join('L')}Z`, stroke, fill: shade(rng, pts, o) };
}

/** An ellipse whose pen passes overshoot, so the ends never quite meet. */
export function roughEllipse(rng: Rng, cx: number, cy: number, rx: number, ry: number, o: RoughOptions = {}): Drawing {
  const n = 12;
  const k = (o.roughness ?? 1) * Math.min(1.8, 0.4 + (rx + ry) / 90);
  const ring = (count: number, from: number, wobble: number): Point[] =>
    Array.from({ length: count }, (_, i) => {
      const a = from + (i / n) * Math.PI * 2;
      const e = range(rng, -wobble, wobble);
      return [cx + Math.cos(a) * (rx + e), cy + Math.sin(a) * (ry + e)];
    });
  let stroke = '';
  for (let p = 0; p < (o.passes ?? 2); p++) stroke += smooth(ring(n + 2, range(rng, -2.4, -1.4), k));
  const clean = Array.from({ length: 28 }, (_, i): Point => [cx + Math.cos((i / 28) * Math.PI * 2) * rx, cy + Math.sin((i / 28) * Math.PI * 2) * ry]);
  return { shape: `M${clean.map((p) => xy(...p)).join('L')}Z`, stroke, fill: shade(rng, clean, o) };
}

export interface InkStyle extends RoughOptions {
  /** Solid colour under the strokes, so the shape covers what is behind it. */
  paper?: string;
  /** Colour of the shading. Default: the ink colour. */
  tint?: string;
  /** Line colour. Default `currentColor`. */
  ink?: string;
  /** Line width. Default 1.6. */
  width?: number;
  /** Shading line width. Default 1.2 (3 for dots). */
  shadeWidth?: number;
}

/** Colours and widths may come from page data, so they cannot be allowed to close an attribute. */
const esc = (v: string | number) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Turn a drawing into SVG markup. */
export function inkMarkup(d: Drawing, s: InkStyle = {}): string {
  const ink = s.ink ?? 'currentColor';
  const under = s.fill === 'solid' ? (s.tint ?? s.paper) : s.paper;
  let out = '';
  if (under && d.shape) out += `<path d="${d.shape}" fill="${esc(under)}"/>`;
  if (d.fill) out += `<path d="${d.fill}" fill="none" stroke="${esc(s.tint ?? ink)}" stroke-width="${esc(s.shadeWidth ?? (s.fill === 'dots' ? 3 : 1.2))}" stroke-linecap="round"/>`;
  if (ink !== 'none') out += `<path d="${d.stroke}" fill="none" stroke="${esc(ink)}" stroke-width="${esc(s.width ?? 1.6)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return out;
}

export interface Sketchpad {
  line(x1: number, y1: number, x2: number, y2: number, s?: InkStyle): Sketchpad;
  curve(pts: Point[], s?: InkStyle): Sketchpad;
  polygon(pts: Point[], s?: InkStyle): Sketchpad;
  rect(x: number, y: number, w: number, h: number, s?: InkStyle & { radius?: number }): Sketchpad;
  circle(cx: number, cy: number, r: number, s?: InkStyle): Sketchpad;
  ellipse(cx: number, cy: number, rx: number, ry: number, s?: InkStyle): Sketchpad;
  /** Add raw SVG markup. */
  raw(markup: string): Sketchpad;
  /** The markup drawn so far. */
  toString(): string;
  /** A complete `<svg>` document. */
  svg(w: number, h: number, attrs?: string): string;
}

/**
 * A page to draw winter scenes on. Later shapes cover earlier ones when they
 * have `paper`. The same seed always gives the same drawing.
 *
 *   sketchpad({ seed: 7 }).circle(50, 50, 30, { fill: 'hachure' }).svg(100, 100)
 */
export function sketchpad(base: InkStyle & { seed?: number } = {}): Sketchpad {
  const rng = createRng(base.seed ?? 7);
  let out = '';
  const put = (d: Drawing, s: InkStyle) => {
    out += inkMarkup(d, s);
    return pad;
  };
  const mix = <T extends InkStyle>(s?: T) => ({ ...base, ...s }) as T;
  const open = (stroke: string, s: InkStyle) => put({ shape: '', stroke, fill: '' }, s);
  const pad: Sketchpad = {
    line: (x1, y1, x2, y2, s) => open(roughLine(rng, x1, y1, x2, y2, mix(s)), mix(s)),
    curve: (pts, s) => open(roughCurve(rng, pts, mix(s)), mix(s)),
    polygon: (pts, s) => put(roughPolygon(rng, pts, mix(s)), mix(s)),
    rect: (x, y, w, h, s) => put(roughRect(rng, x, y, w, h, mix(s)), mix(s)),
    circle: (cx, cy, r, s) => put(roughEllipse(rng, cx, cy, r, r, mix(s)), mix(s)),
    ellipse: (cx, cy, rx, ry, s) => put(roughEllipse(rng, cx, cy, rx, ry, mix(s)), mix(s)),
    raw(m) {
      out += m;
      return pad;
    },
    toString: () => out,
    svg: (w, h, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${attrs}>${out}</svg>`,
  };
  return pad;
}
