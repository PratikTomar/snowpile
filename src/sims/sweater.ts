import { rasterize } from '../core/font';
import { contrast } from '../core/math';
import { type Rng, createRng } from '../core/rng';

export type SweaterPalette = [bg: string, main: string, accent: string, light: string];

export const SWEATER_PALETTES: Record<string, SweaterPalette> = {
  classic: ['#b3202a', '#f4ead5', '#1f5c3a', '#ffffff'],
  nordic: ['#1d2a4d', '#f2ede3', '#c8323c', '#ffffff'],
  forest: ['#1f4a36', '#f1e6cf', '#d9a441', '#ffffff'],
  candy: ['#f3ecdf', '#c8283a', '#2e6b4a', '#ffffff'],
  midnight: ['#14161f', '#e9e4d8', '#4f8fd6', '#ffffff'],
};

/** Palette index used for knitted text: the first of light/main/accent that reads on the background. */
export function textIndex(p: SweaterPalette): number {
  let best = 3;
  let bestC = 0;
  for (const i of [3, 1, 2]) {
    const c = contrast(p[i], p[0]);
    if (c >= 3) return i;
    if (c > bestC) [best, bestC] = [i, c];
  }
  return best;
}

/** A readable text colour for content laid over a knit in this palette. */
export function inkFor(palette: keyof typeof SWEATER_PALETTES | SweaterPalette = 'classic'): string {
  const p = resolvePalette(palette);
  return contrast('#ffffff', p[0]) >= contrast('#1a1410', p[0]) ? '#ffffff' : '#1a1410';
}

export function resolvePalette(palette?: keyof typeof SWEATER_PALETTES | SweaterPalette): SweaterPalette {
  return Array.isArray(palette) ? palette : SWEATER_PALETTES[(palette as string) ?? 'classic'] ?? SWEATER_PALETTES.classic;
}

const M = (rows: string[]) => rows;
const MOTIFS: Record<string, string[]> = {
  snowflake: M(['....#....', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '....#....']),
  tree: M(['....#....', '...###...', '..#####..', '...###...', '..#####..', '.#######.', '#########', '....#....', '....#....']),
  reindeer: M(['#.#.........', '.#..........', '###.........', '.##.........', '..#########.', '..#########.', '..##.....##.', '..#.#...#.#.', '..#.#...#.#.']),
  heart: M(['.........', '.##...##.', '####.####', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........']),
  star: M(['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.', '.#.....#.']),
};
export const MOTIF_NAMES = Object.keys(MOTIFS);

export interface SweaterOptions {
  /** Width in stitches. Default: one seamless repeat of the motif band. */
  width?: number;
  palette?: keyof typeof SWEATER_PALETTES | SweaterPalette;
  /** Text knitted into the middle, e.g. a name. */
  text?: string;
  motifs?: string[];
  seed?: number;
}

export interface SweaterPattern {
  w: number;
  h: number;
  /** Palette index per stitch, row-major. */
  cells: Uint8Array;
  palette: SweaterPalette;
}

/** Generate a fair-isle "ugly sweater" knit chart. Deterministic for a given seed. */
export function knit(opts: SweaterOptions = {}): SweaterPattern {
  const rng: Rng = createRng(opts.seed ?? 1225);
  const palette = resolvePalette(opts.palette);
  const ink = textIndex(palette);
  const names = opts.motifs?.length ? opts.motifs.filter((m) => MOTIFS[m]) : MOTIF_NAMES;
  // Choose a motif sequence for the band.
  const seq: string[] = [];
  for (let i = 0; i < 4; i++) seq.push(names[Math.floor(rng() * names.length)]);
  const gap = 3;
  const period = seq.reduce((s, m) => s + MOTIFS[m][0].length + gap, 0);
  const text = opts.text?.trim() ? rasterize(opts.text.trim().toUpperCase(), 1) : null;
  const w = Math.max(opts.width ?? period, text ? text.w + 8 : 0);

  const rows: Uint8Array[] = [];
  const row = (fn: (x: number) => number) => {
    const r = new Uint8Array(w);
    for (let x = 0; x < w; x++) r[x] = fn(x);
    rows.push(r);
  };
  const rib = () => {
    row((x) => (x % 2 ? 0 : 0));
    row((x) => (x % 4 < 2 ? 1 : 0));
  };
  const zig = (c: number, flip = false) => {
    const pat = flip ? [2, 1, 0] : [0, 1, 2];
    for (const k of pat) row((x) => ((x + k) % 4 === 0 || (k === 1 && x % 2 === 1) ? c : 0));
  };
  const dots = (c: number) => row((x) => (x % 4 === 1 ? c : 0));
  const blank = () => row(() => 0);
  const band = () => {
    for (let y = 0; y < 9; y++) {
      let ox = Math.floor(gap / 2);
      const r = new Uint8Array(w);
      let k = 0;
      while (ox < w) {
        const m = MOTIFS[seq[k % seq.length]];
        const col = k % 2 ? 2 : 1;
        const line = m[y];
        for (let x = 0; x < line.length && ox + x < w; x++) if (line[x] === '#') r[ox + x] = col;
        ox += line.length + gap;
        k++;
      }
      rows.push(r);
    }
  };

  rib();
  zig(2);
  blank();
  dots(1);
  blank();
  band();
  blank();
  dots(1);
  blank();
  if (text) {
    zig(1, true);
    blank();
    const ox = Math.floor((w - text.w) / 2);
    for (let y = 0; y < text.h; y++) row((x) => (x >= ox && x < ox + text.w && text.bits[y * text.w + x - ox] ? ink : 0));
    blank();
    zig(1);
    blank();
    dots(2);
    blank();
    band();
    blank();
  }
  zig(2, true);
  rib();

  const h = rows.length;
  const cells = new Uint8Array(w * h);
  rows.forEach((r, y) => cells.set(r, y * w));
  return { w, h, cells, palette };
}
