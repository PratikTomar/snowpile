/** The component gallery: every component live, with one code example per way to use it. */
import { DOODLES, defineElements, sketchpad, toast } from '../src/ui/index';
import type { SnowmanHandle } from '../src/ui/index';
import { attached } from '../src/ui/registry';

type Lang = 'html' | 'react' | 'wc' | 'tw';
const LANGS: [Lang, string, string][] = [
  ['html', 'HTML', "import 'snowpile/ui.css'\nimport { enhance } from 'snowpile/ui'\nenhance()"],
  ['react', 'React', "import { Sketch, KnitTabs, GiftBox } from 'snowpile/react'"],
  ['wc', 'Element', "import 'snowpile/elements'"],
  ['tw', 'Tailwind', '@plugin "snowpile/tailwind";'],
];

interface Item {
  title: string;
  text: string;
  /** Columns out of 12. */
  span: number;
  tall?: number;
  demo: string;
  code: Partial<Record<Lang, string>> & { html: string };
}

const doodle = (n: string) => `<span class="wfx-doodle" data-doodle="${n}"></span>`;
const fill = (f: string) => `<div class="wfx-sketch" data-fill="${f}"><span>${f}</span></div>`;

const TREE = sketchpad({ seed: 4, width: 2 })
  .rect(26, 60, 8, 10, { paper: '#7d6350' })
  .polygon([[30, 8], [54, 60], [6, 60]], { paper: '#dfe7e4', tint: '#2f5d46', fill: 'hachure', gap: 5, angle: 60, shadeWidth: 2 })
  .svg(60, 74, 'width="64" color="#1d2a33" aria-hidden="true"');

const SCENE = `sketchpad({ seed: 7 })
  .circle(50, 28, 16, { paper: '#fff' })
  .rect(20, 50, 60, 36, { fill: 'cross' })
  .svg(100, 100)`;

const groups: [string, Item[]][] = [
  [
    'Sketched',
    [
      {
        title: 'Sketch box',
        text: 'A hand-drawn outline with five kinds of shading. It redraws itself when you hover, and always settles on the same drawing.',
        span: 8,
        demo: `<div class="ui-fills">${['hachure', 'cross', 'zigzag', 'dots', 'none'].map(fill).join('')}<div class="wfx-sketch" data-shape="ellipse" data-fill="hachure" data-gap="12"><span>ellipse</span></div></div>`,
        code: { html: '<div class="wfx-sketch" data-fill="hachure">…</div>', react: '<Sketch fill="cross" roughness={1.5}>…</Sketch>', wc: '<wfx-sketch fill="zigzag">…</wfx-sketch>' },
      },
      {
        title: 'Sketch button',
        text: 'A real button. Shading fills in on hover.',
        span: 4,
        demo: '<div class="ui-col"><button class="wfx-sketch-button wfx-sketch-button--solid" data-fill="solid">Send the letter</button><button class="wfx-sketch-button" data-fill="hachure">Save a draft</button></div>',
        code: { html: '<button class="wfx-sketch-button" data-fill="hachure">Save</button>', react: '<SketchButton fill="solid">Send</SketchButton>', wc: '<wfx-sketch-button fill="solid">Send</wfx-sketch-button>' },
      },
      {
        title: 'Form controls',
        text: 'Native input, checkbox, radio and progress, drawn in pen.',
        span: 4,
        demo: '<div class="ui-col ui-wide"><input class="wfx-sketch-input" placeholder="Dear Santa" aria-label="Letter"><label class="ui-label"><input type="checkbox" class="wfx-check" checked>I have been good</label><progress class="wfx-sketch-progress" value="64" max="100" aria-label="Goodness"></progress></div>',
        code: { html: '<input class="wfx-sketch-input">\n<input type="checkbox" class="wfx-check">', react: '<SketchInput /> <SketchCheck /> <SketchProgress value={64} max={100} />', wc: '<wfx-check name="good" checked></wfx-check>' },
      },
      {
        title: 'Pen marks',
        text: 'Annotate a few words in a sentence. Each mark draws itself when it scrolls into view.',
        span: 8,
        demo: '<p class="ui-prose">Pack the <span class="wfx-mark" data-mark="circle">warm socks</span>, <span class="wfx-mark" data-mark="highlight">feed the fire</span>, skip the <span class="wfx-mark" data-mark="strike">small talk</span> and be home <span class="wfx-mark" data-mark="underline">before dark</span></p>',
        code: { html: '<span class="wfx-mark" data-mark="circle">warm socks</span>', react: '<Mark type="highlight">feed the fire</Mark>', wc: '<wfx-mark type="underline">before dark</wfx-mark>' },
      },
      {
        title: 'Doodles',
        text: 'Eight small winter drawings that follow your text colour. Hover one and it is drawn again.',
        span: 8,
        demo: `<div class="ui-doodles">${DOODLES.map(doodle).join('')}</div>`,
        code: { html: '<span class="wfx-doodle" data-doodle="mitten"></span>', react: '<Doodle name="mug" size={64} />', wc: '<wfx-doodle doodle="cabin" size="64"></wfx-doodle>' },
      },
      {
        title: 'Sketchpad',
        text: 'Draw your own. Returns an SVG string, on the server too. The cabin at the top of this page is made with it.',
        span: 4,
        demo: `<div class="ui-canvas">${sketchpad({ seed: 7 }).circle(50, 28, 16, { paper: '#fff' }).rect(20, 50, 60, 36, { fill: 'cross' }).svg(100, 100, 'aria-hidden="true"')}</div>`,
        code: { html: SCENE, react: SCENE, wc: SCENE, tw: SCENE },
      },
    ],
  ],
  [
    'Surfaces',
    [
      {
        title: 'Frosted glass',
        text: 'Blurs what is behind it while crystals grow in from the edges. Wipe them with the cursor.',
        span: 6,
        demo: `<div class="ui-backdrop"><div class="ui-doodles">${['pine', 'gift', 'cabin', 'star', 'pine'].map(doodle).join('')}</div><div class="wfx-glass ui-pad" data-frost-edge data-wipe>Breath on a cold window</div></div>`,
        code: { html: '<div class="wfx-glass" data-frost-edge data-wipe>…</div>', react: '<FrostedGlass frostEdge wipe>…</FrostedGlass>', wc: '<wfx-glass frost-edge wipe>…</wfx-glass>', tw: '<div class="wfx-glass frost-blur-lg p-6" data-wipe>…</div>' },
      },
      {
        title: 'Knit card',
        text: 'Drawn stitches with a ribbed hem. The text colour adjusts to each palette.',
        span: 6,
        demo: '<div class="ui-row"><div class="wfx-knit ui-pad" data-palette="nordic">Nordic<br><small>plain stitch</small></div><div class="wfx-knit ui-pad" data-palette="forest">Forest<br><small>plain stitch</small></div><div class="wfx-knit ui-pad" data-palette="candy" data-pattern="fairisle" data-stitch="5"><b>Candy</b><br><small>fair isle</small></div></div>',
        code: { html: '<div class="wfx-knit" data-palette="nordic">…</div>', react: '<KnitCard palette="candy" pattern="fairisle">…</KnitCard>', wc: '<wfx-knit palette="forest">…</wfx-knit>', tw: '<div class="knit-forest rounded-xl p-6">…</div>' },
      },
      {
        title: 'Knit tabs',
        text: 'The open tab is knitted into its panel. Arrow keys, Home and End move between tabs.',
        span: 8,
        demo: '<div class="wfx-tabs ui-wide" data-label="Packing list"><div data-tab="Wool">Two jumpers, one hat and the scarf your aunt made</div><div data-tab="Boots">Dry them by the fire, not in it</div><div data-tab="Sledge">Wax the runners before the hill</div></div>',
        code: { html: '<div class="wfx-tabs">\n  <div data-tab="Wool">…</div>\n  <div data-tab="Boots">…</div>\n</div>', react: "<KnitTabs items={[{ label: 'Wool', content: … }]} />", wc: '<wfx-tabs><div data-tab="Wool">…</div></wfx-tabs>' },
      },
      {
        title: 'Ice slab',
        text: 'Bevelled ice with hairline cracks. The highlight follows the pointer.',
        span: 4,
        demo: '<div class="wfx-ice ui-pad ui-wide">Glacier</div>',
        code: { html: '<div class="wfx-ice">…</div>', react: '<IceSlab>…</IceSlab>', wc: '<wfx-ice>…</wfx-ice>' },
      },
    ],
  ],
  [
    'Controls',
    [
      {
        title: 'Frozen button',
        text: 'Each press cracks the ice from where you clicked. The third shatters it, then it freezes over again.',
        span: 6,
        demo: '<button class="wfx-frozen">Break the ice</button>',
        code: { html: '<button class="wfx-frozen">Break the ice</button>', react: '<FrozenButton onShatter={…}>Break the ice</FrozenButton>', wc: '<wfx-frozen hits="3">Break the ice</wfx-frozen>' },
      },
      {
        title: 'Ornament toggle',
        text: 'A native checkbox. The bauble swings across and turns gold.',
        span: 6,
        demo: '<div class="ui-col"><label class="ui-label"><input type="checkbox" class="wfx-toggle" role="switch" checked>Lights on</label><label class="ui-label"><input type="checkbox" class="wfx-toggle" role="switch">Snow day</label></div>',
        code: { html: '<input type="checkbox" class="wfx-toggle" role="switch">', react: '<OrnamentToggle checked={on} onChange={…} />', wc: '<wfx-toggle name="lights" checked></wfx-toggle>', tw: '<input type="checkbox" class="wfx-toggle text-2xl">' },
      },
      {
        title: 'Candy cane',
        text: 'A native progress bar and range slider with moving candy stripes.',
        span: 6,
        demo: '<div class="ui-col ui-wide"><progress class="wfx-progress" id="ui-prog" value="60" max="100" aria-label="Candy"></progress><input type="range" class="wfx-slider" id="ui-range" value="60" aria-label="Candy amount"></div>',
        code: { html: '<progress class="wfx-progress" value="60" max="100"></progress>\n<input type="range" class="wfx-slider">', react: '<CandyProgress value={60} max={100} />\n<CandySlider value={v} onChange={…} />', wc: '<wfx-progress value="60" max="100"></wfx-progress>\n<wfx-slider value="60"></wfx-slider>', tw: '<progress class="wfx-progress h-4" value="60" max="100"></progress>' },
      },
      {
        title: 'Knit input',
        text: 'A text field sewn onto a knitted patch.',
        span: 6,
        demo: '<input class="wfx-input" placeholder="Wish list" aria-label="Wish list">',
        code: { html: '<input class="wfx-input" placeholder="Wish list">', react: '<KnitInput palette="forest" placeholder="Wish list" />', wc: '<wfx-input placeholder="Wish list"></wfx-input>', tw: '<input class="wfx-input w-full">' },
      },
    ],
  ],
  [
    'Messages',
    [
      {
        title: 'Frosted modal',
        text: 'A native dialog, so focus and Escape work by themselves. Frost creeps in while it is open.',
        span: 6,
        demo: '<button class="wfx-sketch-button" data-wfx-open="ui-modal">Open the window</button><dialog class="wfx-modal" id="ui-modal" aria-labelledby="ui-modal-t"><h3 id="ui-modal-t">It is cold out there</h3><p>Frost grows in from the edges while this is open. Wipe it with the cursor.</p><button class="wfx-sketch-button wfx-sketch-button--solid" data-fill="solid" data-wfx-close>Close the window</button></dialog>',
        code: { html: '<button data-wfx-open="hello">Open</button>\n<dialog class="wfx-modal" id="hello">…</dialog>', react: '<FrostedModal open={open} onClose={() => setOpen(false)}>…</FrostedModal>' },
      },
      {
        title: 'Snow toast',
        text: 'A short message with snow on top. Hover it to stop the clock.',
        span: 6,
        demo: '<button class="wfx-sketch-button" id="ui-toast">Send a toast</button>',
        code: { html: "toast('Mittens found', { action: { label: 'Undo', onClick } })", react: "import { toast } from 'snowpile/react'\ntoast('Mittens found')", wc: "toast('Mittens found')", tw: "toast('Mittens found')" },
      },
    ],
  ],
  [
    'Edges',
    [
      {
        title: 'Icy border',
        text: 'A frosted edge with its own row of icicles.',
        span: 4,
        demo: '<div class="wfx-icy ui-pad ui-wide">Frozen over</div>',
        code: { html: '<div class="wfx-icy">…</div>', react: '<IcyBorder length={30}>…</IcyBorder>', wc: '<wfx-icy length="30">…</wfx-icy>', tw: '<div class="icy-border p-6">…</div>' },
      },
      {
        title: 'Snow cap',
        text: 'Snow resting on a button, card or image.',
        span: 4,
        demo: '<div class="ui-row"><button class="ui-plain wfx-snowcap">Subscribe</button><div class="wfx-snowcap ui-chip">Card</div></div>',
        code: { html: '<button class="wfx-snowcap">Subscribe</button>', react: '<SnowCap as="button">Subscribe</SnowCap>', wc: '<wfx-snowcap depth="22">…</wfx-snowcap>', tw: '<button class="snowcap">Subscribe</button>' },
      },
      {
        title: 'Light border',
        text: 'A garland that twinkles along the top. CSS only.',
        span: 4,
        demo: '<div class="wfx-lights ui-wide ui-boxed">Deck the halls</div>',
        code: { html: '<div class="wfx-lights">…</div>', react: '<LightsBorder position="bottom">…</LightsBorder>', wc: '<wfx-lights position="bottom">…</wfx-lights>', tw: '<div class="wfx-lights rounded-xl">…</div>' },
      },
      {
        title: 'Dividers',
        text: 'A horizontal rule as a pen line, knit stitches, a candy stripe or icicles.',
        span: 12,
        demo: '<div class="ui-wide"><hr class="wfx-divider wfx-divider--pen"><hr class="wfx-divider"><hr class="wfx-divider wfx-divider--candy"><hr class="wfx-divider wfx-divider--icicle"></div>',
        code: { html: '<hr class="wfx-divider wfx-divider--pen">', react: '<WinterDivider variant="pen" />', wc: '<wfx-divider variant="candy"></wfx-divider>', tw: '<hr class="wfx-divider my-8">' },
      },
    ],
  ],
  [
    'Toys',
    [
      {
        title: 'Snowman builder',
        text: 'Click the hat, nose, scarf, arms or buttons to change them, or knock it down and stack the snowballs again. Works from the keyboard.',
        span: 8,
        tall: 400,
        demo: '<div class="ui-builder"><div class="wfx-snowman" id="ui-snowman" style="--size:248px"></div><div class="ui-col"><button class="wfx-sketch-button" id="sm-shuffle">Surprise me</button><button class="wfx-sketch-button" id="sm-save">Save as SVG</button><button class="wfx-sketch-button" id="sm-reset">Knock it down</button></div></div>',
        code: { html: '<div class="wfx-snowman" data-build data-hat="beanie"></div>', react: '<Snowman build hat="beanie" onChange={setLook} />', wc: '<wfx-snowman hat="bucket" size="240"></wfx-snowman>' },
      },
      {
        title: 'Snow globe',
        text: 'Drag the dome to shake it. The snow swirls, drifts down and settles.',
        span: 4,
        tall: 400,
        demo: `<div class="wfx-globe" style="--size:200px">${TREE}</div>`,
        code: { html: '<div class="wfx-globe">…scene…</div>', react: '<SnowGlobe size={220}>…</SnowGlobe>', wc: '<wfx-globe size="220">…</wfx-globe>', tw: '<div class="wfx-globe [--size:16rem]">…</div>' },
      },
      {
        title: 'Gift box',
        text: 'Click to untie the bow and lift the lid. Good for a coupon.',
        span: 4,
        tall: 288,
        demo: '<wfx-gift><div class="ui-coupon"><b>WINTER25</b>25% off, just for you</div></wfx-gift>',
        code: { html: '<div class="wfx-gift">…your content…</div>', react: '<GiftBox onOpen={…}>…</GiftBox>', wc: '<wfx-gift paper="#1f5c3a">…</wfx-gift>', tw: '<div class="wfx-gift min-h-60">…</div>' },
      },
      {
        title: 'Scratch the frost',
        text: 'Scratch the ice off to read what is underneath. Enter also reveals it.',
        span: 4,
        tall: 288,
        demo: '<div class="wfx-scratch ui-secret ui-wide"><b>Secret Santa</b>You drew the office cat</div>',
        code: { html: '<div class="wfx-scratch">…</div>', react: '<ScratchFrost onReveal={…}>…</ScratchFrost>', wc: '<wfx-scratch threshold="0.5">…</wfx-scratch>', tw: '<div class="wfx-scratch p-8">…</div>' },
      },
      {
        title: 'Mitten cursor',
        text: 'A native CSS cursor, so it never lags. Move over this area and press down.',
        span: 4,
        tall: 288,
        demo: '<div class="wfx-mitten wfx-sketch ui-wide" style="min-height:200px;display:grid;place-items:center"><button class="wfx-sketch-button">Point at me</button></div>',
        code: { html: '<body class="wfx-mitten">', react: '<MittenCursor color="#2f5d46">…</MittenCursor>', wc: '<body class="wfx-mitten" data-color="#2f5d46">', tw: '<body class="wfx-mitten">' },
      },
    ],
  ],
];

const pressed = (box: HTMLElement, on: Element) => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

export function mountUi(grid: HTMLElement, section: HTMLElement, themeBtns: HTMLElement, langBtns: HTMLElement, setup: HTMLElement) {
  defineElements();
  const codes: { el: HTMLElement; code: Item['code'] }[] = [];
  for (const [name, items] of groups) {
    const g = document.createElement('section');
    g.className = 'ui-group';
    g.innerHTML = `<h3>${name}</h3><div class="ui-items"></div>`;
    for (const it of items) {
      const card = document.createElement('article');
      card.className = 'ui-card';
      card.style.setProperty('--span', String(it.span));
      if (it.tall) card.style.setProperty('--tall', `${it.tall}px`);
      card.innerHTML = `<div class="ui-demo">${it.demo}</div><h4>${it.title}</h4><p>${it.text}</p><pre><code></code></pre>`;
      codes.push({ el: card.querySelector<HTMLElement>(':scope > pre code')!, code: it.code });
      g.lastElementChild!.appendChild(card);
    }
    grid.appendChild(g);
  }

  const show = (k: Lang) => {
    // Where there is no special form, the plain class is the way to use it.
    for (const c of codes) c.el.textContent = c.code[k] ?? c.code.html;
    setup.textContent = LANGS.find((l) => l[0] === k)![2];
  };
  for (const [k, label] of LANGS) {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', () => {
      pressed(langBtns, b);
      show(k);
    });
    langBtns.appendChild(b);
  }
  pressed(langBtns, langBtns.firstElementChild!);
  show('html');

  themeBtns.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-theme]');
    if (!b) return;
    section.classList.toggle('dark', b.dataset.theme === 'dark');
    pressed(themeBtns, b);
    // Fields are inked as an image, so draw them again once the new text colour has settled.
    setTimeout(() => section.querySelectorAll('.wfx-sketch-input').forEach((f) => (attached(f, 'sketch') as { redraw(): void } | undefined)?.redraw()), 320);
  });

  const q = <T extends HTMLElement>(s: string) => section.querySelector<T>(s)!;
  // The slider drives the progress bar.
  q('#ui-range').addEventListener('input', (e) => (q<HTMLProgressElement>('#ui-prog').value = Number((e.target as HTMLInputElement).value)));

  const NOTES = ['Mittens found under the sofa', 'The kettle has boiled', 'It is snowing again'];
  let n = 0;
  q('#ui-toast').addEventListener('click', () => toast(NOTES[n++ % NOTES.length], { action: { label: 'Dismiss', onClick() {} } }));

  const man = () => attached(q('#ui-snowman'), 'snowman') as SnowmanHandle;
  q('#sm-shuffle').addEventListener('click', () => man().shuffle());
  q('#sm-reset').addEventListener('click', () => man().reset());
  q('#sm-save').addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = 'snowman.svg';
    a.href = URL.createObjectURL(new Blob([man().svg()], { type: 'image/svg+xml' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

