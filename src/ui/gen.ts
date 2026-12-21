/**
 * Pure, seeded shape generators for the UI components. No DOM: everything
 * returns path data or SVG strings, so it runs (and is tested) anywhere.
 */
import { type Rng, createRng, range } from '../core/rng';
import { roughCurve, roughLine, roughRect } from '../core/rough';

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Encode an SVG string as a CSS-safe data URL (no base64: smaller and gzip-friendly). */
export function svgUrl(svg: string): string {
  const s = svg.replace(/"/g, "'").replace(/[\r\n%#()<>?[\\\]^`{|}]/g, encodeURIComponent);
  return `url("data:image/svg+xml,${s}")`;
}

const svg = (w: number, h: number, body: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>${body}</svg>`;

export interface Crack {
  d: string;
  width: number;
}

/**
 * Radial ice cracks from an impact point. Each crack is a jagged polyline that
 * may fork once. Every point stays inside [0, w] × [0, h].
 */
export function crackPaths(rng: Rng, x: number, y: number, w: number, h: number, count = 5): Crack[] {
  const out: Crack[] = [];
  const clampX = (v: number) => Math.max(0, Math.min(w, v));
  const clampY = (v: number) => Math.max(0, Math.min(h, v));
  const reach = Math.max(w, h) * 0.45;
  const walk = (sx: number, sy: number, a: number, len: number, width: number, depth: number) => {
    let px = sx;
    let py = sy;
    let d = `M${r1(px)} ${r1(py)}`;
    let travelled = 0;
    while (travelled < len) {
      const step = range(rng, 5, 14);
      a += range(rng, -0.45, 0.45);
      px = clampX(px + Math.cos(a) * step);
      py = clampY(py + Math.sin(a) * step);
      d += `L${r1(px)} ${r1(py)}`;
      travelled += step;
      if (depth === 0 && rng() < 0.18) walk(px, py, a + (rng() < 0.5 ? -1 : 1) * range(rng, 0.5, 1.1), (len - travelled) * 0.6, width * 0.6, 1);
      if (px <= 0 || px >= w || py <= 0 || py >= h) break;
    }
    out.push({ d, width: r1(width) });
  };
  const base = rng() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const a = base + (i / count) * Math.PI * 2 + range(rng, -0.3, 0.3);
    walk(x, y, a, reach * range(rng, 0.4, 1), range(rng, 0.8, 1.6), 0);
  }
  return out;
}

/**
 * A row of icicles hanging from a solid top band, as one closed path.
 * Lengths vary; every point stays inside [0, width] × [0, height].
 */
export function icicleRow(width: number, height: number, rng: Rng): string {
  const band = Math.min(3, height * 0.15);
  let d = `M0 0H${r1(width)}V${r1(band)}`;
  let x = width;
  while (x > 0) {
    const gap = range(rng, 0, 5);
    x -= gap;
    if (x <= 0) break;
    d += `H${r1(x)}`;
    const bw = Math.min(x, range(rng, 4, 11));
    const long = rng() < 0.3 ? range(rng, 0.7, 1) : range(rng, 0.18, 0.6);
    const tip = band + (height - band) * long;
    const tx = x - bw / 2 + range(rng, -1, 1);
    d += `Q${r1(x - bw * 0.15)} ${r1(band + (tip - band) * 0.55)} ${r1(Math.max(0, Math.min(width, tx)))} ${r1(tip)}`;
    d += `Q${r1(x - bw * 0.85)} ${r1(band + (tip - band) * 0.55)} ${r1(x - bw)} ${r1(band)}`;
    x -= bw;
  }
  return `${d}H0Z`;
}

export const icicleSvg = (width: number, height: number, seed = 7) =>
  svg(Math.round(width), height, `<path d="${icicleRow(width, height, createRng(seed))}"/>`, ' preserveAspectRatio="none"');

/**
 * A lumpy snow cap: soft bumps along the top, tapering at both ends, flat
 * along the bottom. Returns a closed path inside [0, width] × [0, height].
 */
export function snowcapPath(width: number, height: number, rng: Rng): string {
  const pts: [number, number][] = [[0, height * 0.92]];
  let x = 0;
  while (x < width) {
    x = Math.min(width, x + range(rng, 12, 30));
    const edge = Math.min(x, width - x) / Math.min(40, width / 2);
    const taper = Math.min(1, edge);
    const lump = range(rng, 0.1, 0.5) * height;
    pts.push([x, height - (height - lump) * (0.25 + 0.75 * taper)]);
  }
  pts[pts.length - 1] = [width, height * 0.92];
  // Smooth with quadratic curves through midpoints.
  let d = `M0 ${r1(height)}L${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    d += `Q${r1(ax)} ${r1(ay)} ${r1((ax + bx) / 2)} ${r1((ay + by) / 2)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `${d}L${r1(lx)} ${r1(ly)}L${r1(width)} ${r1(height)}Z`;
}

export function snowcapSvg(width: number, height: number, seed = 3): string {
  const w = Math.round(width);
  const d = snowcapPath(w, height, createRng(seed));
  return svg(
    w,
    height,
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#eef6fd"/><stop offset="1" stop-color="#cfe2f3"/></linearGradient></defs><path d="${d}" fill="url(#s)"/>`,
    ' preserveAspectRatio="none"',
  );
}

/** One knit "V" stitch, tiled along dividers. Used as a mask, so colour comes from CSS. */
export const stitchSvg = () =>
  svg(
    12,
    14,
    '<ellipse cx="3.7" cy="7" rx="2.3" ry="5.4" transform="rotate(-28 3.7 7)"/><ellipse cx="8.3" cy="7" rx="2.3" ry="5.4" transform="rotate(28 8.3 7)"/>',
  );

const pen = (d: string, w = 1.8) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Hand-drawn checkbox and radio outlines, a tick and a dot. Used as masks. */
export const checkSvg = (kind: 'box' | 'tick') => {
  const rng = createRng(kind === 'box' ? 4 : 9);
  return svg(24, 24, kind === 'box' ? pen(roughRect(rng, 3, 3, 18, 18, { radius: 2 }).stroke) : pen(roughCurve(rng, [[5, 12], [10, 18], [21, 3]]), 2.6));
};

/** A pen line that tiles along dividers: both ends sit at the same height. */
export const penLineSvg = () => {
  const rng = createRng(12);
  const wave = (y: number) => roughCurve(rng, [[0, y], [60, y - 1.4], [120, y + 1.2], [180, y - 1], [240, y]], { passes: 1, roughness: 0 });
  return svg(240, 10, pen(wave(5)) + pen(wave(6), 1) + pen(roughLine(rng, 40, 4, 200, 6, { passes: 1 }), 0.8));
};

/** A 32px mitten: `open`, `point` (with little movement lines) or `grab`. */
export function mittenSvg(mode: 'open' | 'point' | 'grab', color: string, cuff: string): string {
  const top = mode === 'grab' ? 13 : 9;
  const line = ' stroke="#1d2a33" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
  const body =
    `<path d="M11 24V${top}a5.5 5.5 0 0 1 11 0V24z" fill="${color}"${line}/>` +
    (mode === 'grab' ? `<path d="M11 19q5-4 8 0" fill="none"${line}/>` : `<path d="M11.4 17 8 13.6a2.5 2.5 0 0 0-3.7 3.4l6.9 7z" fill="${color}"${line}/>`) +
    `<rect x="9.5" y="22.5" width="14" height="6" rx="2" fill="${cuff}"${line}/>`;
  const ticks = mode === 'point' ? `<path d="M20 4l1.5-2.5M24 7l3-1.5" fill="none"${line}/>` : '';
  return svg(32, 32, `<g transform="rotate(-14 16 16)">${body}${ticks}</g>`);
}

const BULBS = ['#ff5a5f', '#ffd166', '#5ee07a', '#5ab8ff'];

/** A 120×28 tile of sagging wire with four bulbs. */
export const garlandSvg = () => {
  let body = '<path d="M0 4Q15 16 30 4T60 4T90 4T120 4" fill="none" stroke="#2b3a2f" stroke-width="1.6"/>';
  BULBS.forEach((c, i) => {
    const x = 15 + i * 30;
    body += `<rect x="${x - 2.5}" y="9" width="5" height="4.5" rx="1" fill="#3d4a3f"/><ellipse cx="${x}" cy="19" rx="4.2" ry="6.2" fill="${c}"/><ellipse cx="${x - 1.4}" cy="16.8" rx="1.2" ry="2.2" fill="#fff" opacity=".6"/>`;
  });
  return svg(120, 28, body);
};

/** Halo tile matching the garland: glows on bulbs 1 and 3. Shifted in steps to twinkle. */
export const glowSvg = () =>
  svg(
    120,
    28,
    '<defs><radialGradient id="g"><stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/><stop offset=".35" stop-color="#fff2c0" stop-opacity=".55"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></radialGradient></defs><circle cx="15" cy="19" r="13" fill="url(#g)"/><circle cx="75" cy="19" r="13" fill="url(#g)"/>',
  );

/** Fine fractal noise used as a frost grain on glass and ice. */
export const noiseSvg = () =>
  svg(
    160,
    160,
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 -.18"/></filter><rect width="100%" height="100%" filter="url(#n)"/>',
  );

/** Faint crackle lines for the ice slab (stretched to fit). */
export function crackleSvg(seed = 11): string {
  const rng = createRng(seed);
  let body = '';
  for (const c of crackPaths(rng, 140, 30, 200, 120, 4)) body += `<path d="${c.d}" stroke-width="${c.width * 0.6}"/>`;
  for (const c of crackPaths(rng, 40, 100, 200, 120, 3)) body += `<path d="${c.d}" stroke-width="${c.width * 0.5}"/>`;
  return svg(200, 120, `<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".55">${body}</g>`, ' preserveAspectRatio="none"');
}

/**
 * Tracks how much of a rectangle has been scratched away, on a coarse grid,
 * so the scratch card never needs `getImageData`.
 */
export class Coverage {
  readonly cols: number;
  readonly rows: number;
  private cells: Uint8Array;
  private hit = 0;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly cell = 12,
  ) {
    this.cols = Math.max(1, Math.ceil(w / cell));
    this.rows = Math.max(1, Math.ceil(h / cell));
    this.cells = new Uint8Array(this.cols * this.rows);
  }
  /** Mark a disc of radius r around (x, y). */
  mark(x: number, y: number, r: number) {
    const c = this.cell;
    for (let gy = Math.max(0, Math.floor((y - r) / c)); gy <= Math.min(this.rows - 1, Math.floor((y + r) / c)); gy++) {
      for (let gx = Math.max(0, Math.floor((x - r) / c)); gx <= Math.min(this.cols - 1, Math.floor((x + r) / c)); gx++) {
        const cx = (gx + 0.5) * c - x;
        const cy = (gy + 0.5) * c - y;
        if (cx * cx + cy * cy > r * r) continue;
        const i = gy * this.cols + gx;
        if (!this.cells[i]) {
          this.cells[i] = 1;
          this.hit++;
        }
      }
    }
  }
  /** Mark a stroke from (x0, y0) to (x1, y1). */
  line(x0: number, y0: number, x1: number, y1: number, r: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.5)));
    for (let i = 0; i <= n; i++) this.mark(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r);
  }
  /** Fraction cleared, 0..1. */
  fraction() {
    return this.hit / this.cells.length;
  }
}
