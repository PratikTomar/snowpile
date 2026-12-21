/** The snowman as an SVG string, one group per part. Pure, so it renders on the server too. */
import { type Point, sketchpad } from '../core/rough';

export const SNOWMAN_PARTS = {
  hat: ['top', 'beanie', 'bucket', 'none'],
  nose: ['carrot', 'coal', 'twig'],
  scarf: ['red', 'green', 'gold', 'none'],
  arms: ['up', 'wave', 'down', 'none'],
  buttons: ['three', 'two', 'none'],
} as const;

export type SnowmanPart = keyof typeof SNOWMAN_PARTS;
export type SnowmanLook = { [K in SnowmanPart]: (typeof SNOWMAN_PARTS)[K][number] };

export const DEFAULT_LOOK: SnowmanLook = { hat: 'top', nose: 'carrot', scarf: 'red', arms: 'wave', buttons: 'three' };

/** Merge a look over a base, ignoring anything that is not a known part. Looks can come from attributes or saved data, and end up in markup. */
export function safeLook(next: Partial<Record<SnowmanPart, unknown>>, base: SnowmanLook = DEFAULT_LOOK): SnowmanLook {
  const look: Record<string, string> = { ...base };
  for (const p of Object.keys(SNOWMAN_PARTS) as SnowmanPart[]) {
    const v = next[p];
    if (typeof v === 'string' && (SNOWMAN_PARTS[p] as readonly string[]).includes(v)) look[p] = v;
  }
  return look as SnowmanLook;
}

const COAL = '#26323a';
const SCARF = { red: '#a93226', green: '#2f5d46', gold: '#c98a1b' } as const;

export interface SnowmanDrawOptions extends Partial<SnowmanLook> {
  seed?: number;
  /** How many snowballs are stacked: 0 to 3. Accessories appear at 3. Default 3. */
  balls?: number;
  /** Make each part a labelled SVG button. */
  interactive?: boolean;
}

export function snowmanSvg(o: SnowmanDrawOptions = {}): string {
  const look = safeLook(o);
  const seed = o.seed ?? 3;
  const balls = Math.max(0, Math.min(3, o.balls ?? 3));
  // Each part has its own seed, so changing the hat does not redraw the rest.
  const pen = (n: number) => sketchpad({ seed: seed * 31 + n, width: 2, roughness: 0.9 });
  const ball = (n: number, cy: number, r: number) =>
    `<g class="wfx-snowman__ball" data-ball="${n}">${pen(n)
      .circle(100, cy, r, { paper: '#fff' })
      .curve(Array.from({ length: 5 }, (_, i): Point => [100 + Math.cos(0.15 + i * 0.32) * r * 0.78, cy + Math.sin(0.15 + i * 0.32) * r * 0.78]), { passes: 1, width: 1.2, ink: COAL })}</g>`;
  const part = (name: SnowmanPart, hit: string, art: string) => {
    const attrs = o.interactive ? ` role="button" tabindex="0" aria-label="Change ${name}, now ${look[name]}"` : '';
    return `<g class="wfx-snowman__part" data-part="${name}"${attrs}>${o.interactive ? `<rect ${hit} fill="transparent"/>` : ''}${art}</g>`;
  };

  let s = String(pen(9).curve([[22, 246], [70, 250], [130, 247], [180, 250]], { width: 1.6 }));
  const arms = () => {
    const p = pen(10);
    const twig = (side: 1 | -1, up: boolean) => {
      const x = 100 + side * 33;
      const [hx, hy] = [100 + side * 78, up ? 98 : 158];
      p.line(x, 134, hx, hy, { width: 2.6 }).line(100 + side * 63, up ? 110 : 151, 100 + side * 68, up ? 94 : 166).line(100 + side * 67, up ? 107 : 153, 100 + side * 83, up ? 108 : 147);
    };
    if (look.arms !== 'none') {
      twig(1, look.arms !== 'down');
      twig(-1, look.arms === 'up');
    }
    return part('arms', 'x="16" y="92" width="168" height="74"', String(p));
  };
  if (balls > 2) s += arms();
  if (balls > 0) s += ball(1, 204, 44);
  if (balls > 1) s += ball(2, 137, 33);
  if (balls > 2) {
    s += ball(3, 82, 25);
    const buttons = pen(11);
    const ys = look.buttons === 'three' ? [128, 142, 156] : look.buttons === 'two' ? [132, 148] : [];
    for (const y of ys) buttons.circle(100, y, 3, { paper: COAL });
    s += part('buttons', 'x="88" y="118" width="24" height="46"', String(buttons));

    s += String(pen(12).circle(91, 76, 2.2, { paper: COAL }).circle(109, 76, 2.2, { paper: COAL }).curve([[89, 92], [95, 97], [105, 97], [111, 92]], { passes: 1, ink: COAL }));

    const nose = pen(13);
    if (look.nose === 'carrot') nose.polygon([[99, 80], [99, 88], [126, 87]], { paper: '#f3d3b0', tint: '#d9681d', fill: 'hachure', gap: 3, angle: 80, shadeWidth: 2 });
    else if (look.nose === 'coal') nose.circle(100, 84, 4, { paper: COAL });
    else nose.line(100, 84, 120, 79, { width: 2.6 }).line(112, 81, 116, 74);
    s += part('nose', 'x="92" y="78" width="36" height="13"', String(nose));

    const scarf = pen(14);
    if (look.scarf !== 'none') {
      const c = SCARF[look.scarf];
      const wool = { paper: '#f4ece6', tint: c, fill: 'hachure' as const, gap: 4, shadeWidth: 2.4 };
      scarf.polygon([[112, 110], [126, 107], [133, 146], [119, 149]], { ...wool, angle: 10 });
      for (const x of [121, 126, 131]) scarf.line(x, 147, x + 1, 154, { passes: 1 });
      scarf.polygon([[77, 101], [100, 108], [123, 101], [126, 110], [100, 118], [74, 110]], { ...wool, angle: 75 });
    }
    s += part('scarf', 'x="72" y="100" width="62" height="20"', String(scarf));

    const hat = pen(15);
    if (look.hat === 'top') {
      hat.rect(80, 26, 40, 34, { paper: '#dbe2e5', tint: COAL, fill: 'hachure', gap: 3.2, shadeWidth: 1.8 });
      hat.rect(80, 50, 40, 8, { paper: SCARF.red });
      hat.ellipse(100, 60, 32, 5, { paper: COAL });
    } else if (look.hat === 'beanie') {
      hat.polygon([[77, 64], [79, 46], [90, 35], [110, 35], [121, 46], [123, 64]], { paper: '#e2ebe6', tint: SCARF.green, fill: 'zigzag', gap: 6, angle: 90, shadeWidth: 2 });
      hat.rect(74, 58, 52, 11, { paper: '#fff', radius: 4 }).circle(100, 29, 8, { paper: '#fff', fill: 'dots', gap: 5, shadeWidth: 1.6 });
    } else if (look.hat === 'bucket') {
      hat.polygon([[82, 28], [118, 28], [126, 62], [74, 62]], { paper: '#cfd8dc', fill: 'hachure', gap: 6, angle: 88 }).ellipse(100, 62, 27, 4.5, { paper: '#e9eff0' });
    }
    s += part('hat', 'x="68" y="20" width="64" height="48"', String(hat));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" ${o.interactive ? 'role="group" aria-label="Snowman"' : 'role="img" aria-label="Snowman"'}>${s}</svg>`;
}
