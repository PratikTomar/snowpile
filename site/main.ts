import {
  aurora,
  countdown,
  fireplace,
  fireworks,
  frost,
  icicles,
  lights,
  snow,
  sound,
  sweater,
  sweaterCanvas,
  SWEATER_PALETTES,
  setZIndex,
} from '../src/index';
import { enhance, toast } from '../src/ui/index';
import { mountHorizon, mountScene } from './scene';
import { mountTerminal } from './terminal';
import { mountUi } from './ui';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;

mountScene($('#scene'));
mountHorizon($('#horizon'));

const menu = $('#menu');
const links = $('#links');
const setMenu = (on: boolean) => {
  links.classList.toggle('open', on);
  menu.setAttribute('aria-expanded', String(on));
};
menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', () => setMenu(false));

document.querySelectorAll<HTMLElement>('[data-copy]').forEach((b) =>
  b.addEventListener('click', () => {
    navigator.clipboard?.writeText(b.dataset.copy!).then(
      () => toast(`Copied ${b.dataset.copy}`, { duration: 2200 }),
      () => toast('Could not copy. Select the text instead'),
    );
  }),
);

// ---- effects -------------------------------------------------------------
setZIndex(15);
const snowOpts = { accumulate: 'h1, .hero .wfx-sketch-button, .nye .wfx-sketch-button, [data-winter-catch]', rate: 2, preload: 2.4, size: [1.3, 4] as [number, number], outline: '#1d2a33' };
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
  { key: 'snow', title: 'Snow', text: 'Falls at three depths and drifts in gusts from the cursor. The near flakes land on real elements and pile up.', code: "snow({ accumulate: 'h1, button' })", on: true, start: () => snow(snowOpts) },
  { key: 'icicles', title: 'Icicles', text: 'Grow under edges and drip. Click one and it snaps, then shatters at the bottom of the window.', code: "icicles({ target: 'nav' })", on: true, start: () => icicles({ target: '.eave, .fx-list, .term, .sweater-preview', length: 40 }) },
  { key: 'lights', title: 'String lights', text: 'A rope that sags between pins, sways in the breeze and swings when the cursor brushes it.', code: "lights({ mode: 'twinkle' })", on: true, start: () => lights({ target: '.eave, .sweater-preview', edge: 'top', span: 120 }) },
  { key: 'fire', title: 'Fireplace', text: 'A pixel fire with embers and warm light. Hover to fan the flames. It burns in the footer.', code: "fireplace({ target: 'footer' })", on: true, start: () => fireplace({ target: '#footer', height: 170, logs: true }) },
  { key: 'aurora', title: 'Aurora', text: 'Slow curtains of northern light for dark sections. It hangs over the New Year countdown.', code: "aurora({ target: '.night' })", on: true, start: () => aurora({ target: '#nye', opacity: 0.55 }) },
  { key: 'frost', title: 'Frost', text: 'Ice crystals creep in from the window edges. Wipe them away and they grow back.', code: "frost({ wipe: 'hover' })", on: false, start: () => frost() },
  { key: 'fireworks', title: 'Fireworks', text: 'Peony, ring, willow, palm, crossette and heart bursts. Click any empty spot to launch one.', code: 'fireworks({ click: true })', on: false, start: () => fireworks({ click: true }) },
  { key: 'sound', title: 'Sound', text: 'A crackling fire, ice that cracks, gifts that pop and snow that crunches. Synthesised, and silent until you ask.', code: 'sound({ fire: true })', on: false, start: () => sound({ fire: true }) },
  { key: 'sweater', title: 'Ugly sweater', text: 'Knits snowflakes, trees, reindeer and your own text into any background. Try it on the terminal frame.', code: "sweater('.card', { text: 'HO HO' })", on: false, start: () => sweater('.term', { palette: 'nordic', stitch: 7 }) },
  { key: 'countdown', title: 'Countdown', text: 'Counts down to local midnight on 1 January and ends with a fireworks finale.', code: "countdown({ target: '#clock' })", on: true, start: () => countdown({ target: '#clock' }) },
];

const grid = $('#effect-grid');
for (const c of cards) {
  const el = document.createElement('li');
  el.className = 'fx';
  el.innerHTML = `<label><input type="checkbox" class="wfx-check" aria-label="${c.title}" ${c.on ? 'checked' : ''}><span class="fx-top"><h3>${c.title}</h3><code>${c.code}</code></span><p>${c.text}</p></label>`;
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

// ---- snow controls ---------------------------------------------------------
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
  (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(blizzard));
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
  wearBtn.lastChild!.textContent = worn ? 'Take it off the footer' : 'Wear it on the footer';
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
mountUi($('#ui-grid'), $('#ui'), $('#ui-theme'), $('#ui-lang'), $('#ui-setup'));

document.querySelectorAll<HTMLPreElement>('main pre').forEach((pre) => {
  pre.classList.add('code-block');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copy-code';
  btn.textContent = 'Copy';
  btn.addEventListener('click', () => {
    const text = (pre.querySelector('code') ?? pre).textContent ?? '';
    navigator.clipboard?.writeText(text.trim()).then(
      () => {
        btn.textContent = 'Copied';
        setTimeout(() => (btn.textContent = 'Copy'), 1600);
      },
      () => toast('Could not copy. Select the text instead'),
    );
  });
  pre.appendChild(btn);
});
enhance(document);

// ---- terminal preview ---------------------------------------------------------
mountTerminal($<HTMLCanvasElement>('#term-canvas'), $('#term-tabs'), $('#term-cmd'));

// Expose for debugging and automated screenshots.
(window as unknown as Record<string, unknown>).__wfx = { live, fw };
