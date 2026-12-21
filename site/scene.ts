/** The hero: a cabin drawn with snowpile's own sketchpad. The roof, chimney and fence are real snow catchers. */
import { type Point, sketchpad, snowmanSvg } from '../src/ui/index';

const INK = '#1d2a33';
const RED = '#a93226';
const PINE = '#2f5d46';
const W = 1600;
const H = 800;

/** Boxes snow can land on, in scene units. */
const CATCH: { id: string; box: [number, number, number, number] }[] = [
  { id: 'roof', box: [1062, 262, 356, 128] },
  { id: 'chimney', box: [1312, 176, 60, 84] },
  { id: 'fence', box: [40, 664, 470, 40] },
];

export function mountScene(host: HTMLElement) {
  const p = sketchpad({ seed: 21, width: 2.2 });
  p.raw(
    `<defs><linearGradient id="snowfield" gradientUnits="userSpaceOnUse" x1="0" y1="560" x2="0" y2="800"><stop offset="0" stop-color="#e6ecee"/><stop offset="1" stop-color="#b8c4ca"/></linearGradient></defs>`,
  );

  // Far hills, faint.
  const hill = (pts: Point[], fill: string, o: number) => {
    const line = pts.map(([x, y]) => `${x} ${y}`);
    p.raw(`<path d="M${line.join('L')}V${H}H0Z" fill="${fill}"/>`);
    p.curve(pts, { width: 1.6, ink: `rgba(29,42,51,${o})` });
  };
  const ridge = (f: (x: number) => number): Point[] => Array.from({ length: 41 }, (_, i) => [i * 40, f(i * 40)]);
  hill(ridge((x) => 520 - 70 * Math.sin(x / 260 + 0.6) - 26 * Math.sin(x / 97)), '#c1ccd1', 0.35);

  const pine = (x: number, base: number, s: number) => {
    p.rect(x - 6 * s, base - 26 * s, 12 * s, 28 * s, { paper: '#7d6350' });
    for (const [y, w, h] of [[-100, 56, 82], [-150, 45, 76], [-196, 31, 66]])
      p.polygon(
        [[x, base + y * s], [x + w * s, base + (y + h) * s], [x + w * 0.4 * s, base + (y + h - 7) * s], [x - w * 0.4 * s, base + (y + h - 7) * s], [x - w * s, base + (y + h) * s]],
        { paper: '#d3dcdc', tint: PINE, fill: 'hachure', gap: 6.5 * s, angle: 62, shadeWidth: 2.4 * s, width: 2 },
      );
  };
  pine(905, 600, 0.8);
  pine(1530, 610, 1.15);

  // The snowfield everything stands on.
  hill(ridge((x) => 622 - 34 * Math.sin(x / 330 + 2.2) + 8 * Math.sin(x / 120)), 'url(#snowfield)', 0.8);
  for (const [x, y, n] of [[640, 700, 5], [930, 742, 7], [1480, 716, 5], [240, 752, 6]] as const)
    for (let i = 0; i < n; i++) p.line(x + i * 13, y, x + i * 13 - 18, y + 13, { passes: 1, width: 1.2, ink: 'rgba(29,42,51,.35)' });
  pine(985, 650, 1.05);

  // Cabin.
  p.rect(1312, 176, 60, 130, { paper: '#d9b8ae', tint: RED, fill: 'cross', gap: 13, angle: 0 });
  p.rect(1052, 384, 376, 262, { paper: '#e9edec' });
  for (let y = 412; y < 640; y += 27) p.line(1052, y, 1428, y, { passes: 1, width: 1.5 });
  p.polygon([[1000, 392], [1062, 262], [1418, 262], [1480, 392]], { paper: '#e7d3cc', tint: RED, fill: 'hachure', gap: 10, angle: 68, shadeWidth: 3.2 });
  p.rect(1000, 390, 480, 13, { paper: '#e9edec' });
  // The one warm thing on the page: light in the windows.
  for (const x of [1092, 1204]) {
    p.rect(x, 448, 78, 86, { paper: '#f8cf62', tint: '#e59a2b', fill: 'hachure', gap: 9, angle: -30, shadeWidth: 2 });
    p.line(x + 39, 448, x + 39, 534).line(x, 491, x + 78, 491);
    p.rect(x - 7, 534, 92, 9, { paper: '#e9edec' });
  }
  p.rect(1326, 456, 70, 190, { paper: '#cfe0d6', tint: PINE, fill: 'hachure', gap: 7, angle: 90, shadeWidth: 2 });
  p.circle(1385, 556, 4, { paper: INK });
  p.circle(1361, 494, 17, { paper: '#cfe0d6', tint: PINE, fill: 'zigzag', gap: 5 });
  p.curve([[1300, 655], [1350, 648], [1420, 650], [1470, 660]]);
  p.curve([[1346, 160], [1362, 132], [1336, 108], [1358, 78], [1340, 52]], { width: 1.8, ink: 'rgba(29,42,51,.6)' });

  // Fence.
  for (const y of [668, 694]) p.rect(28, y, 494, 11, { paper: '#d8dfe0' });
  for (let x = 48; x < 520; x += 92) p.polygon([[x, 650], [x + 10, 640], [x + 20, 650], [x + 20, 732], [x, 732]], { paper: '#d8dfe0', fill: 'hachure', gap: 11, angle: 80 });

  // Snowman, from the builder component.
  p.raw(`<svg x="668" y="462" width="196" height="255" viewBox="0 0 200 260">${snowmanSvg({ hat: 'beanie', scarf: 'red', arms: 'wave' })}</svg>`);

  host.innerHTML = p.svg(W, H, 'aria-hidden="true"');
  for (const { id, box } of CATCH) {
    const el = document.createElement('div');
    el.className = `catch catch-${id}`;
    el.dataset.winterCatch = '';
    const [x, y, w, h] = box;
    Object.assign(el.style, { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
    host.appendChild(el);
  }
  const eave = document.createElement('div');
  eave.className = 'eave';
  Object.assign(eave.style, { left: `${(1004 / W) * 100}%`, top: `${(392 / H) * 100}%`, width: `${(472 / W) * 100}%`, height: `${(12 / H) * 100}%` });
  host.appendChild(eave);
}

/** The line where the day page meets the night one: hills and small pines in silhouette. */
export function mountHorizon(host: HTMLElement) {
  const y = (x: number) => 74 - 24 * Math.sin(x / 210) - 9 * Math.sin(x / 71);
  let d = `M0 ${y(0)}`;
  for (let x = 20; x <= 1600; x += 20) d += `L${x} ${y(x).toFixed(1)}`;
  let trees = '';
  for (const [x, s] of [[90, 1], [128, 0.7], [410, 0.9], [446, 1.2], [484, 0.8], [905, 0.8], [1180, 1.1], [1222, 0.8], [1490, 1.2], [1530, 0.8]])
    trees += `M${x} ${y(x) - 46 * s}l${13 * s} ${22 * s}h${-6 * s}l${11 * s} ${28 * s}h${-36 * s}l${11 * s} ${-28 * s}h${-6 * s}z`;
  host.innerHTML = `<svg viewBox="0 0 1600 120" preserveAspectRatio="none" aria-hidden="true"><path d="${d}V121H0Z${trees}" fill="#131c23"/></svg>`;
}
