/** Tiny 5×7 bitmap font, shared by the terminal and the knitted sweater. */
const G: Record<string, string> = {
  A: '.###.#...##...#######...##...##...#',
  B: '####.#...##...#####.#...##...#####.',
  C: '.###.#...##....#....#....#...#.###.',
  D: '####.#...##...##...##...##...#####.',
  E: '######....#....####.#....#....#####',
  F: '######....#....####.#....#....#....',
  G: '.###.#...##....#.####...##...#.####',
  H: '#...##...##...#######...##...##...#',
  I: '.###...#....#....#....#....#...###.',
  J: '..###...#....#....#....#.#..#..##..',
  K: '#...##..#.#.#..##...#.#..#..#.#...#',
  L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##.#.##...##...##...#',
  N: '#...##...###..##.#.##..###...##...#',
  O: '.###.#...##...##...##...##...#.###.',
  P: '####.#...##...#####.#....#....#....',
  Q: '.###.#...##...##...##.#.##..#..##.#',
  R: '####.#...##...#####.#.#..#..#.#...#',
  S: '.#####....#.....###.....#....#####.',
  T: '#####..#....#....#....#....#....#..',
  U: '#...##...##...##...##...##...#.###.',
  V: '#...##...##...##...##...#.#.#...#..',
  W: '#...##...##...##.#.##.#.##.#.#.#.#.',
  X: '#...##...#.#.#...#...#.#.#...##...#',
  Y: '#...##...#.#.#...#....#....#....#..',
  Z: '#####....#...#...#...#...#....#####',
  '0': '.###.#...##..###.#.###..##...#.###.',
  '1': '..#...##....#....#....#....#...###.',
  '2': '.###.#...#....#...#...#...#...#####',
  '3': '####.....#....#.###.....#....#####.',
  '4': '...#...##..#.#.#..#.#####...#....#.',
  '5': '######....####.....#....##...#.###.',
  '6': '..##..#...#....####.#...##...#.###.',
  '7': '#####....#...#...#...#....#....#...',
  '8': '.###.#...##...#.###.#...##...#.###.',
  '9': '.###.#...##...#.####....#...#..##..',
  ' ': '...................................',
  '!': '..#....#....#....#....#.........#..',
  '?': '.###.#...#....#...#...#.........#..',
  '.': '................................#..',
  ',': '.........................#...#.....',
  ':': '............#.........#............',
  '-': '................###................',
  "'": '..#....#...#.......................',
  '&': '.##..#..#.#.#...#...#.#.##..#..##.#',
  '+': '.......#....#..#####..#....#.......',
  '/': '....#...#....#...#...#....#...#....',
  '#': '.#.#..#.#.#####.#.#.#####.#.#..#.#.',
  '*': '..#..#.#.#.###.#####.###.#.#.#..#..',
  '♥': '......#.#.###########.###...#......',
};

export const GLYPH_W = 5;
export const GLYPH_H = 7;

export interface Bitmap {
  w: number;
  h: number;
  /** 1 = ink. Row-major. */
  bits: Uint8Array;
}

function glyph(ch: string): string {
  const g = G[ch] ?? G[ch.toUpperCase()] ?? G['?'];
  return g.padEnd(35, '.');
}

/** Rasterize text (with \n for lines) at an integer scale. */
export function rasterize(text: string, scale = 1, gap = 1): Bitmap {
  const lines = text.replace(/❄/g, '*').replace(/❤/g, '♥').split('\n');
  const adv = (GLYPH_W + gap) * scale;
  const lineH = (GLYPH_H + 2) * scale;
  const w = Math.max(1, ...lines.map((l) => [...l].length * adv - gap * scale));
  const h = lines.length * lineH - 2 * scale;
  const bits = new Uint8Array(w * h);
  lines.forEach((line, li) => {
    [...line].forEach((ch, ci) => {
      const g = glyph(ch);
      for (let gy = 0; gy < GLYPH_H; gy++)
        for (let gx = 0; gx < GLYPH_W; gx++) {
          if (g[gy * GLYPH_W + gx] !== '#') continue;
          for (let sy = 0; sy < scale; sy++)
            for (let sx = 0; sx < scale; sx++) {
              const x = ci * adv + gx * scale + sx;
              const y = li * lineH + gy * scale + sy;
              if (x < w && y < h) bits[y * w + x] = 1;
            }
        }
    });
  });
  return { w, h, bits };
}

/** Word-wrap and pick the biggest scale (up to maxScale) that fits in maxW × maxH. */
export function fitText(text: string, maxW: number, maxH: number, maxScale = 3): Bitmap {
  for (let s = maxScale; s >= 1; s--) {
    const perLine = Math.max(1, Math.floor((maxW + s) / ((GLYPH_W + 1) * s)));
    const lines: string[] = [];
    const words = text.split(/\s+/).filter(Boolean);
    // A word that doesn't fit on one line needs a smaller scale.
    if (s > 1 && words.some((w) => [...w].length > perLine)) continue;
    for (const word of words) {
      const last = lines[lines.length - 1];
      if (last !== undefined && (last + ' ' + word).length <= perLine) lines[lines.length - 1] = last + ' ' + word;
      else lines.push(word.slice(0, perLine));
    }
    const bmp = rasterize(lines.join('\n'), s);
    if ((bmp.w <= maxW && bmp.h <= maxH) || s === 1) return bmp;
  }
  return rasterize(text, 1);
}
