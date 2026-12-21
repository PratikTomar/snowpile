/** Winter doodles drawn by the sketch engine. Pure: returns SVG strings. */
import { type InkStyle, type Point, type Sketchpad, sketchpad } from '../core/rough';

const RED = '#a93226';
const PINE = '#2f5d46';
const GOLD = '#d49a2a';
const WHITE = '#fff';

/** Each doodle draws inside a 100 × 100 box. */
const DRAW = {
  pine(p: Sketchpad) {
    p.rect(45, 80, 10, 15, { paper: '#8a6242', fill: 'none' });
    const tier = (y: number, w: number, h: number) =>
      p.polygon([[50, y], [50 + w, y + h], [50 + w * 0.4, y + h - 4], [50 - w * 0.4, y + h - 4], [50 - w, y + h]], { paper: '#dfe7e4', tint: PINE, fill: 'hachure', gap: 4.5, angle: 62, shadeWidth: 1.8 });
    tier(48, 32, 35);
    tier(26, 25, 32);
    tier(6, 17, 28);
  },
  snowflake(p: Sketchpad) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 2;
      const at = (r: number, t = 0): Point => [50 + Math.cos(a + t) * r, 50 + Math.sin(a + t) * r];
      p.line(50, 50, ...at(43));
      p.line(...at(24), ...at(37, 0.35)).line(...at(24), ...at(37, -0.35));
      p.line(...at(13), ...at(20, 0.55)).line(...at(13), ...at(20, -0.55));
    }
  },
  mitten(p: Sketchpad) {
    p.polygon([[30, 68], [29, 36], [33, 19], [46, 11], [60, 14], [67, 28], [67, 44], [80, 36], [89, 41], [87, 52], [70, 68]], { paper: '#f1dcd6', tint: RED, fill: 'hachure', gap: 4.5, shadeWidth: 1.9 });
    p.rect(26, 68, 48, 20, { paper: WHITE, radius: 5 });
    for (let x = 34; x < 72; x += 8) p.line(x, 71, x, 85, { passes: 1 });
  },
  mug(p: Sketchpad) {
    p.ellipse(75, 60, 13, 14).ellipse(75, 60, 7, 8);
    p.polygon([[22, 38], [71, 38], [68, 82], [61, 89], [32, 89], [25, 82]], { paper: '#e9eff0', tint: RED, fill: 'zigzag', gap: 9, angle: 0, shadeWidth: 1.8 });
    p.ellipse(46.5, 38, 24.5, 7, { paper: '#7a5236' });
    p.circle(39, 36, 5, { paper: WHITE }).circle(51, 37, 5, { paper: WHITE });
    p.curve([[36, 26], [31, 19], [38, 12], [33, 5]], { passes: 1 }).curve([[55, 26], [50, 19], [57, 12], [52, 5]], { passes: 1 });
  },
  gift(p: Sketchpad) {
    p.rect(18, 46, 64, 44, { paper: '#e9eff0', tint: PINE, fill: 'cross', gap: 8, shadeWidth: 1.3 });
    p.rect(12, 32, 76, 15, { paper: '#e9eff0', tint: PINE, fill: 'hachure', gap: 4, shadeWidth: 1.5 });
    p.rect(44, 32, 12, 58, { paper: '#f1dcd6', tint: RED, fill: 'hachure', gap: 3.5, shadeWidth: 1.8 });
    p.ellipse(37, 22, 12, 8, { paper: '#f1dcd6' }).ellipse(63, 22, 12, 8, { paper: '#f1dcd6' }).circle(50, 27, 5, { paper: RED });
  },
  star(p: Sketchpad) {
    const pts = Array.from({ length: 10 }, (_, i): Point => {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? 18 : 42;
      return [50 + Math.cos(a) * r, 52 + Math.sin(a) * r];
    });
    p.polygon(pts, { paper: '#f6ead0', tint: GOLD, fill: 'hachure', gap: 5, shadeWidth: 2 });
  },
  cabin(p: Sketchpad) {
    p.rect(66, 12, 11, 24, { paper: '#e9eff0' });
    p.rect(20, 46, 60, 42, { paper: '#e9eff0' });
    for (let y = 54; y < 88; y += 8) p.line(20, y, 80, y, { passes: 1, width: 1 });
    p.polygon([[10, 48], [30, 22], [70, 22], [90, 48]], { paper: '#f1dcd6', tint: RED, fill: 'hachure', gap: 5, angle: 60, shadeWidth: 1.8 });
    p.rect(30, 58, 15, 14, { paper: '#f7dc8b' }).line(37.5, 58, 37.5, 72, { passes: 1 }).line(30, 65, 45, 65, { passes: 1 });
    p.rect(56, 58, 14, 30, { paper: '#8a6242' });
  },
  skate(p: Sketchpad) {
    p.polygon([[26, 12], [54, 12], [54, 40], [80, 52], [84, 66], [26, 66]], { paper: '#e9eff0', fill: 'dots', gap: 9, shadeWidth: 2 });
    p.rect(24, 10, 32, 10, { paper: WHITE, tint: RED, fill: 'hachure', gap: 4 });
    for (const y of [28, 36, 44]) p.line(44, y, 60, y + 3, { passes: 1 });
    p.line(36, 67, 36, 80).line(70, 67, 70, 80);
    p.curve([[16, 80], [40, 81], [78, 81], [90, 74]], { width: 2.4 });
  },
} as const;

export type DoodleName = keyof typeof DRAW;
export const DOODLES = Object.keys(DRAW) as DoodleName[];

export interface DoodleOptions extends Pick<InkStyle, 'roughness' | 'width'> {
  seed?: number;
}

/** A doodle as an SVG string. Lines use `currentColor`. */
export function doodleSvg(name: DoodleName, o: DoodleOptions = {}): string {
  const p = sketchpad({ seed: o.seed ?? 5, roughness: o.roughness ?? 0.9, width: o.width ?? 1.8 });
  (DRAW[name] ?? DRAW.snowflake)(p);
  return p.svg(100, 100, 'aria-hidden="true"');
}
