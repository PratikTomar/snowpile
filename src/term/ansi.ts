import { B, type Color, G, type PixelBuffer, R } from './buffer';

export type ColorMode = 'truecolor' | '256';

const ESC = '\x1b[';

function to256(c: Color): number {
  const r = R(c);
  const g = G(c);
  const b = B(c);
  // Use the grey ramp for near-greys; it has finer steps than the cube.
  if (Math.abs(r - g) < 10 && Math.abs(g - b) < 10) {
    const v = (r + g + b) / 3;
    if (v < 8) return 16;
    if (v > 248) return 231;
    return 232 + Math.round(((v - 8) / 247) * 23);
  }
  const q = (v: number) => Math.round((v / 255) * 5);
  return 16 + 36 * q(r) + 6 * q(g) + q(b);
}

const fgCode = (c: Color, m: ColorMode) => (m === 'truecolor' ? `38;2;${R(c)};${G(c)};${B(c)}` : `38;5;${to256(c)}`);
const bgCode = (c: Color, m: ColorMode) => (m === 'truecolor' ? `48;2;${R(c)};${G(c)};${B(c)}` : `48;5;${to256(c)}`);

/**
 * Turn a pixel buffer into ANSI, redrawing only cells that changed since the
 * previous frame (pass the same `Encoder` each frame).
 */
export class Encoder {
  private prevTop: Int32Array = new Int32Array(0);
  private prevBot: Int32Array = new Int32Array(0);
  private prevCh: string[] = [];
  constructor(public mode: ColorMode = 'truecolor') {}

  reset() {
    this.prevTop = new Int32Array(0);
  }

  /**
   * Encode a frame. `lines` renders the whole frame as plain lines (no cursor
   * moves), for printing a snapshot into scrollback.
   */
  frame(buf: PixelBuffer, full = false, lines = false): string {
    const cols = buf.w;
    const rows = buf.rows;
    const n = cols * rows;
    if (this.prevTop.length !== n) {
      this.prevTop = new Int32Array(n).fill(-1);
      this.prevBot = new Int32Array(n).fill(-1);
      this.prevCh = new Array(n).fill('');
      full = true;
    }
    // Label characters by cell.
    const chars = new Map<number, [string, Color]>();
    for (const l of buf.labels) {
      if (l.row < 0 || l.row >= rows) continue;
      [...l.text].forEach((ch, k) => {
        const c = l.col + k;
        if (c >= 0 && c < cols) chars.set(l.row * cols + c, [ch, l.fg]);
      });
    }
    let out = '';
    let fg = -1;
    let bg = -1;
    let cursor = -1;
    const m = this.mode;
    if (lines) full = true;
    for (let row = 0; row < rows; row++) {
      if (lines && row) {
        out += '\x1b[0m\n';
        fg = bg = -1;
      }
      cursor = lines ? row * cols : -1;
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const top = buf.data[row * 2 * cols + col];
        const bot = buf.data[(row * 2 + 1) * cols + col];
        const label = chars.get(i);
        const ch = label ? label[0] : top === bot ? ' ' : '▀';
        if (!full && this.prevTop[i] === top && this.prevBot[i] === bot && this.prevCh[i] === ch && (!label || ch === this.prevCh[i])) continue;
        this.prevTop[i] = top;
        this.prevBot[i] = bot;
        this.prevCh[i] = ch;
        if (cursor !== i) out += `${ESC}${row + 1};${col + 1}H`;
        const wantFg = label ? label[1] : top;
        const wantBg = label ? mixBg(top, bot) : bot;
        let sgr = '';
        if (ch !== ' ' && wantFg !== fg) {
          sgr += (sgr ? ';' : '') + fgCode(wantFg, m);
          fg = wantFg;
        }
        if (wantBg !== bg) {
          sgr += (sgr ? ';' : '') + bgCode(wantBg, m);
          bg = wantBg;
        }
        if (sgr) out += `${ESC}${sgr}m`;
        out += ch;
        cursor = i + 1;
      }
    }
    return out;
  }
}

function mixBg(a: Color, b: Color): Color {
  return (((R(a) + R(b)) >> 1) << 16) | (((G(a) + G(b)) >> 1) << 8) | ((B(a) + B(b)) >> 1);
}

/** Pick a colour mode from the environment. */
export function detectColorMode(env: Record<string, string | undefined>): ColorMode {
  const ct = (env.COLORTERM ?? '').toLowerCase();
  if (ct.includes('truecolor') || ct.includes('24bit')) return 'truecolor';
  if (env.WT_SESSION || env.TERM_PROGRAM === 'vscode' || env.TERM_PROGRAM === 'iTerm.app' || env.TERM_PROGRAM === 'WezTerm') return 'truecolor';
  if ((env.TERM ?? '').includes('kitty') || (env.TERM ?? '').includes('alacritty')) return 'truecolor';
  return '256';
}
