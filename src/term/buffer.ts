/** 0xRRGGBB */
export type Color = number;
export const rgb = (r: number, g: number, b: number): Color => ((r & 255) << 16) | ((g & 255) << 8) | (b & 255);
export const R = (c: Color) => (c >> 16) & 255;
export const G = (c: Color) => (c >> 8) & 255;
export const B = (c: Color) => c & 255;

export function mix(a: Color, b: Color, t: number): Color {
  return rgb(R(a) + (R(b) - R(a)) * t, G(a) + (G(b) - G(a)) * t, B(a) + (B(b) - B(a)) * t);
}

export interface Label {
  col: number;
  row: number;
  text: string;
  fg: Color;
}

/**
 * A framebuffer of square-ish pixels. In a terminal each character cell
 * holds two of them (the upper-half block ▀ with fg = top, bg = bottom),
 * so the buffer is `cols` wide and `rows * 2` tall.
 */
export class PixelBuffer {
  w: number;
  h: number;
  data: Uint32Array;
  labels: Label[] = [];
  /** Additive light (RGB floats) for glows and fireworks, composited by `flush`. */
  light: Float32Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
    this.light = new Float32Array(w * h * 3);
  }

  get cols() {
    return this.w;
  }

  get rows() {
    return this.h >> 1;
  }

  fill(c: Color) {
    this.data.fill(c);
    this.labels.length = 0;
  }

  set(x: number, y: number, c: Color) {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = c;
  }

  get(x: number, y: number): Color {
    x |= 0;
    y |= 0;
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.data[y * this.w + x] : 0;
  }

  blend(x: number, y: number, c: Color, a: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    this.data[i] = mix(this.data[i], c, a);
  }

  /** Add light; it is clamped when composited. */
  glow(x: number, y: number, c: Color, a: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.light[i] += R(c) * a;
    this.light[i + 1] += G(c) * a;
    this.light[i + 2] += B(c) * a;
  }

  /** Fade the light layer (trails) — 0 clears it. */
  fade(keep: number) {
    const l = this.light;
    for (let i = 0; i < l.length; i++) l[i] *= keep;
  }

  /** Add the light layer onto the pixels. */
  composite() {
    const { data, light } = this;
    for (let i = 0; i < data.length; i++) {
      const j = i * 3;
      if (light[j] + light[j + 1] + light[j + 2] < 1) continue;
      const c = data[i];
      data[i] = rgb(Math.min(255, R(c) + light[j]), Math.min(255, G(c) + light[j + 1]), Math.min(255, B(c) + light[j + 2]));
    }
  }

  /** Text in terminal cell coordinates (drawn over the pixels). */
  text(col: number, row: number, text: string, fg: Color) {
    this.labels.push({ col, row, text, fg });
  }
}
