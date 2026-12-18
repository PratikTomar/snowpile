import {
  countdown,
  fireplace,
  fireworks,
  frost,
  icicles,
  lights,
  snow,
  sweater,
  sweaterCanvas,
  SWEATER_PALETTES,
  setZIndex,
} from '../src/index';
import { mountTerminal } from './terminal';
import { mountUi } from './ui';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;

const toast = (msg: string) => {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1600);
};

document.querySelectorAll<HTMLElement>('[data-copy]').forEach((b) =>
  b.addEventListener('click', () => {
    navigator.clipboard?.writeText(b.dataset.copy!);
    toast(`Copied: ${b.dataset.copy}`);
  }),
);

// ---- effects -------------------------------------------------------------
// Above the sticky nav (10), below the control panel (20).
setZIndex(15);
const snowOpts = { accumulate: 'h1, .btn, .clock, [data-winter-catch]', rate: 2, preload: 2 };
const fw = fireworks({ click: false });

interface Card {
  key: string;
  title: string;
  text: string;
  code: string;
  on: boolean;
  start: () => Stoppable;
}

type Stoppable = { destroy(): void } | (() => void);
const live = new Map<string, Stoppable>();
const cards: Card[] = [
  {
    key: 'snow',
    title: 'Snow',
    text: 'Flakes at three depths with sway and gusts from the cursor. The near flakes land on real elements and pile up.',
    code: "snow({ accumulate: 'h1, button' })",
    on: true,
    start: () => snow(snowOpts),
  },
  {
    key: 'icicles',
    title: 'Icicles',
    text: 'They grow under edges, drip, and snap off with a click before shattering at the bottom of the screen.',
    code: "icicles({ target: 'nav' })",
    on: true,
    start: () => icicles({ target: '.code-card, .term, .sweater-preview', length: 44 }),
  },
  {
    key: 'lights',
    title: 'String lights',
    text: 'A Verlet rope that sags, sways in the breeze and swings when your cursor brushes it.',
    code: "lights({ mode: 'twinkle' })",
    on: true,
    start: () => lights({ target: '#nav', edge: 'bottom', span: 170 }),
  },
  {
    key: 'fire',
    title: 'Fireplace',
    text: 'A cellular pixel fire with embers and warm light. Hover it to fan the flames.',
    code: "fireplace({ target: 'footer' })",
    on: true,
    start: () => fireplace({ target: '#footer', height: 170, logs: true }),
  },
  {
    key: 'frost',
    title: 'Frost',
    text: 'Hexagonal ice creeps in from the window edges. Wipe it away like breath on glass, and it grows back.',
    code: "frost({ wipe: 'hover' })",
    on: false,
    start: () => frost(),
  },
  {
    key: 'fireworks',
    title: 'Fireworks',
    text: 'Peony, ring, willow, palm, crossette and heart bursts. Click anywhere empty to launch one.',
    code: 'fireworks({ click: true })',
    on: false,
    start: () => fireworks({ click: true }),
  },
  {
    key: 'sweater',
    title: 'Ugly sweater',
    text: 'Knitted backgrounds with snowflakes, trees and reindeer, plus your own text.',
    code: "sweater('.card', { text: 'HO HO' })",
    on: false,
    start: () => sweater('.fx', { palette: 'nordic', stitch: 7 }),
  },
  {
    key: 'countdown',
    title: 'Countdown',
    text: 'Counts down to local midnight on 1 January and ends with a fireworks finale.',
    code: "countdown({ target: '#clock' })",
    on: true,
    start: () => countdown({ target: '#clock' }),
  },
];

const grid = $('#effect-grid');
for (const c of cards) {
  const el = document.createElement('article');
  el.className = 'fx';
  el.dataset.winterCatch = '';
  el.innerHTML = `<header><h3>${c.title}</h3><input type="checkbox" class="switch" aria-label="Toggle ${c.title}" ${c.on ? 'checked' : ''}></header><p>${c.text}</p><code class="snippet">${c.code}</code>`;
  grid.appendChild(el);
  const sw = el.querySelector('input')!;
  const toggle = (on: boolean) => {
    const h = live.get(c.key);
    if (h) {
      typeof h === 'function' ? h() : h.destroy();
      live.delete(c.key);
    }
    if (on) live.set(c.key, c.start());
  };
  sw.addEventListener('change', () => toggle(sw.checked));
  if (c.on) toggle(true);
}

const snowHandle = () => live.get('snow') as ReturnType<typeof snow> | undefined;

// ---- control panel ---------------------------------------------------------
const panel = $('#panel');
$('#panel-toggle').addEventListener('click', () => panel.classList.toggle('closed'));
if (innerWidth < 700) panel.classList.add('closed');
const slider = (id: string, key: 'density' | 'wind' | 'rate' | 'speed') => {
  const input = $<HTMLInputElement>(id);
  input.addEventListener('input', () => {
    (snowOpts as Record<string, unknown>)[key] = Number(input.value);
    snowHandle()?.set({ [key]: Number(input.value) });
  });
};
slider('#c-density', 'density');
slider('#c-wind', 'wind');
slider('#c-rate', 'rate');
slider('#c-speed', 'speed');
$('#c-shake').addEventListener('click', () => snowHandle()?.shake());
$('#c-clear').addEventListener('click', () => snowHandle()?.clear());
let blizzard = false;
$('#c-blizzard').addEventListener('click', (e) => {
  blizzard = !blizzard;
  (e.currentTarget as HTMLElement).classList.toggle('on', blizzard);
  snowHandle()?.set(blizzard ? { density: 650, wind: 140, rate: 6, speed: 150 } : { density: 200, wind: 0, rate: 2, speed: 70 });
});

// ---- sweater studio ---------------------------------------------------------
const swCanvas = $<HTMLCanvasElement>('#sw-canvas');
const swName = $<HTMLInputElement>('#sw-name');
let palette: keyof typeof SWEATER_PALETTES = 'classic';
let seed = 1225;
let worn: ReturnType<typeof sweater> | null = null;
const wearBtn = $('#sw-wear');
const footer = $('#footer');
const wearOpts = () => ({ text: swName.value, palette, seed, stitch: 6, width: 80 });
let pending = 0;
const renderSweater = () => {
  if (pending) return;
  pending = requestAnimationFrame(() => {
    pending = 0;
    const c = sweaterCanvas({ text: swName.value || ' ', palette, seed, width: 64, stitch: 9 });
    swCanvas.width = c.width;
    swCanvas.height = c.height;
    swCanvas.getContext('2d')!.drawImage(c, 0, 0);
    worn?.update(wearOpts());
  });
};
const swatches = $('#sw-palettes');
for (const name of Object.keys(SWEATER_PALETTES)) {
  const b = document.createElement('button');
  b.className = 'swatch' + (name === palette ? ' active' : '');
  const [bg, main, accent] = SWEATER_PALETTES[name];
  b.style.background = `linear-gradient(135deg, ${bg} 50%, ${main} 50% 75%, ${accent} 75%)`;
  b.title = name;
  b.setAttribute('aria-label', `${name} palette`);
  b.addEventListener('click', () => {
    palette = name;
    swatches.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s === b));
    renderSweater();
  });
  swatches.appendChild(b);
}
swName.addEventListener('input', renderSweater);
$('#sw-shuffle').addEventListener('click', () => {
  seed = (Math.random() * 1e9) | 0;
  renderSweater();
});
$('#sw-download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = `sweater-${(swName.value || 'snowpile').toLowerCase()}.png`;
  a.href = swCanvas.toDataURL('image/png');
  a.click();
});
wearBtn.addEventListener('click', () => {
  if (worn) {
    worn();
    worn = null;
  } else {
    worn = sweater(footer, wearOpts());
  }
  footer.classList.toggle('worn', !!worn);
  // A frosted-glass pill keeps the footer text readable on any palette.
  $('#footer-note').classList.toggle('wfx-glass', !!worn);
  $('#footer-note').classList.toggle('wfx-glass--dark', !!worn);
  wearBtn.textContent = worn ? 'Take it off' : 'Wear it (footer)';
  wearBtn.setAttribute('aria-pressed', String(!!worn));
});
renderSweater();

// ---- new year ---------------------------------------------------------------
$('#launch').addEventListener('click', () => {
  const r = $('#clock').getBoundingClientRect();
  fw.launch(r.left + Math.random() * r.width, Math.max(60, r.top - 120));
});
$('#midnight').addEventListener('click', () => {
  const h = live.get('countdown') as { destroy(): void } | undefined;
  h?.destroy();
  live.set('countdown', countdown({ target: '#clock', to: Date.now() + 5200, message: 'Happy 2027!' }));
});

// ---- winter UI ---------------------------------------------------------------
mountUi($('#ui-grid'), $('#ui'), $('#ui-theme'));

// ---- terminal preview ---------------------------------------------------------
mountTerminal($<HTMLCanvasElement>('#term-canvas'), $('#term-tabs'), $('#term-cmd'));

// Expose for debugging and automated screenshots.
(window as unknown as Record<string, unknown>).__wfx = { live, fw };
