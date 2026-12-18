/** The Winter UI gallery: every component live, with snippets for each way to use it. */
import { defineElements, enhance } from '../src/ui/index';

type Lang = 'html' | 'react' | 'wc' | 'tw';
const LANGS: [Lang, string][] = [
  ['html', 'HTML'],
  ['react', 'React'],
  ['wc', 'Element'],
  ['tw', 'Tailwind'],
];

interface Item {
  title: string;
  group: string;
  text: string;
  demo: string;
  code: Record<Lang, string>;
}

const TREE = `<svg viewBox="0 0 60 70" width="64" aria-hidden="true"><path d="M30 4 52 40H40l14 18H6l14-18H8z" fill="#2f8f5b"/><rect x="26" y="58" width="8" height="10" fill="#7a4a24"/><circle cx="30" cy="5" r="4" fill="#ffd27a"/><circle cx="22" cy="34" r="2.5" fill="#ff5a5f"/><circle cx="38" cy="47" r="2.5" fill="#5ab8ff"/><circle cx="33" cy="26" r="2" fill="#ffd166"/></svg>`;

const items: Item[] = [
  {
    title: 'Frosted glass',
    group: 'Surface',
    text: 'Blurred glass with grain and a rim of light. Crystals grow in from the edges. Wipe them with your cursor and they grow back.',
    demo: `<div class="ui-backdrop"><div class="wfx-glass ui-pad" data-frost-edge data-wipe><b>Wipe me</b><br><small>breath on a cold window</small></div></div>`,
    code: {
      html: `<div class="wfx-glass" data-frost-edge data-wipe>…</div>`,
      react: `<FrostedGlass frostEdge wipe>…</FrostedGlass>`,
      wc: `<wfx-glass frost-edge wipe>…</wfx-glass>`,
      tw: `<div class="wfx-glass frost-blur-lg p-6" data-wipe>…</div>`,
    },
  },
  {
    title: 'Knit card',
    group: 'Surface',
    text: 'Real drawn stitches with a ribbed hem. The text colour picks itself for each palette, so candy stays readable.',
    demo: `<div class="ui-row"><div class="wfx-knit ui-pad" data-palette="nordic"><b>Nordic</b><br><small>plain stitch</small></div><div class="wfx-knit ui-pad" data-palette="candy" data-pattern="fairisle" data-stitch="5"><b>Candy</b><br><small>fair-isle</small></div></div>`,
    code: {
      html: `<div class="wfx-knit" data-palette="nordic">…</div>`,
      react: `<KnitCard palette="candy" pattern="fairisle">…</KnitCard>`,
      wc: `<wfx-knit palette="forest">…</wfx-knit>`,
      tw: `<div class="knit-forest rounded-xl p-6">…</div>`,
    },
  },
  {
    title: 'Ice slab',
    group: 'Surface',
    text: 'Bevelled ice with hairline cracks. The highlight follows your pointer.',
    demo: `<div class="wfx-ice ui-pad ui-wide"><b>Glacier</b><br><small>move your cursor over it</small></div>`,
    code: {
      html: `<div class="wfx-ice">…</div>`,
      react: `<IceSlab>…</IceSlab>`,
      wc: `<wfx-ice>…</wfx-ice>`,
      tw: `<div class="wfx-ice p-6">…</div>`,
    },
  },
  {
    title: 'Frozen button',
    group: 'Control',
    text: 'A real button sealed in ice. Each press cracks it from where you clicked. The third press shatters it, and it freezes over again.',
    demo: `<button class="wfx-frozen">Break the ice</button>`,
    code: {
      html: `<button class="wfx-frozen">Break the ice</button>`,
      react: `<FrozenButton onShatter={…}>Break the ice</FrozenButton>`,
      wc: `<wfx-frozen hits="3">Break the ice</wfx-frozen>`,
      tw: `<button class="wfx-frozen text-lg">Break the ice</button>`,
    },
  },
  {
    title: 'Ornament toggle',
    group: 'Control',
    text: 'A native checkbox with a garland track and a bauble that swings and turns gold.',
    demo: `<div class="ui-col"><label class="ui-label"><input type="checkbox" class="wfx-toggle" role="switch" checked> Lights on</label><label class="ui-label"><input type="checkbox" class="wfx-toggle" role="switch"> Snow day</label></div>`,
    code: {
      html: `<input type="checkbox" class="wfx-toggle" role="switch">`,
      react: `<OrnamentToggle checked={on} onChange={…} />`,
      wc: `<wfx-toggle name="lights" checked></wfx-toggle>`,
      tw: `<input type="checkbox" class="wfx-toggle text-2xl">`,
    },
  },
  {
    title: 'Candy cane',
    group: 'Control',
    text: 'A native progress bar and range slider with glossy, moving candy stripes and a bauble thumb.',
    demo: `<div class="ui-col ui-wide"><progress class="wfx-progress" id="ui-prog" value="60" max="100"></progress><input type="range" class="wfx-slider" id="ui-range" value="60" aria-label="Progress"></div>`,
    code: {
      html: `<progress class="wfx-progress" value="60" max="100"></progress>\n<input type="range" class="wfx-slider">`,
      react: `<CandyProgress value={60} max={100} />\n<CandySlider value={v} onChange={…} />`,
      wc: `<wfx-progress value="60" max="100"></wfx-progress>\n<wfx-slider value="60"></wfx-slider>`,
      tw: `<progress class="wfx-progress h-4" value="60" max="100"></progress>`,
    },
  },
  {
    title: 'Knit input',
    group: 'Control',
    text: 'A text field sewn onto a knitted patch, with a warm glow on focus.',
    demo: `<input class="wfx-input" placeholder="Your wish list…" aria-label="Wish list">`,
    code: {
      html: `<input class="wfx-input" placeholder="Your wish list…">`,
      react: `<KnitInput palette="forest" placeholder="…" />`,
      wc: `<wfx-input placeholder="Your wish list…"></wfx-input>`,
      tw: `<input class="wfx-input w-full">`,
    },
  },
  {
    title: 'Icy border',
    group: 'Decor',
    text: 'A frosty edge with a one-off row of icicles under it, generated for the element\u2019s width.',
    demo: `<div class="wfx-icy ui-pad ui-wide">Frozen over</div>`,
    code: {
      html: `<div class="wfx-icy">…</div>`,
      react: `<IcyBorder length={30}>…</IcyBorder>`,
      wc: `<wfx-icy length="30">…</wfx-icy>`,
      tw: `<div class="icy-border p-6">…</div>`,
    },
  },
  {
    title: 'Snow cap',
    group: 'Decor',
    text: 'Lumpy snow resting on anything: buttons, cards or images. CSS alone, with a unique shape per element when JS runs.',
    demo: `<div class="ui-row"><button class="btn wfx-snowcap">Subscribe</button><div class="wfx-snowcap ui-chip">Card</div></div>`,
    code: {
      html: `<button class="wfx-snowcap">Subscribe</button>`,
      react: `<SnowCap as="button">Subscribe</SnowCap>`,
      wc: `<wfx-snowcap depth="22">…</wfx-snowcap>`,
      tw: `<button class="snowcap">Subscribe</button>`,
    },
  },
  {
    title: 'Dividers',
    group: 'Decor',
    text: 'An <hr> as a row of knit stitches, a candy stripe or a line of icicles.',
    demo: `<div class="ui-col ui-wide"><hr class="wfx-divider"><hr class="wfx-divider wfx-divider--candy"><hr class="wfx-divider wfx-divider--icicle"></div>`,
    code: {
      html: `<hr class="wfx-divider wfx-divider--candy">`,
      react: `<WinterDivider variant="icicle" />`,
      wc: `<wfx-divider variant="candy"></wfx-divider>`,
      tw: `<hr class="wfx-divider my-8">`,
    },
  },
  {
    title: 'String lights',
    group: 'Decor',
    text: 'A sagging garland that twinkles along the top of a card. CSS only.',
    demo: `<div class="wfx-lights ui-pad ui-wide ui-boxed">Deck the halls</div>`,
    code: {
      html: `<div class="wfx-lights">…</div>`,
      react: `<LightsBorder position="bottom">…</LightsBorder>`,
      wc: `<wfx-lights position="bottom">…</wfx-lights>`,
      tw: `<div class="wfx-lights rounded-xl">…</div>`,
    },
  },
  {
    title: 'Gift box',
    group: 'Delight',
    text: 'Click to untie the bow, pop the lid and burst the confetti. The content is in the DOM all along. This demo uses the custom element.',
    demo: `<wfx-gift><div class="ui-coupon"><b>WINTER25</b><small>25% off, just for you</small></div></wfx-gift>`,
    code: {
      html: `<div class="wfx-gift">…your content…</div>`,
      react: `<GiftBox onOpen={…}>…</GiftBox>`,
      wc: `<wfx-gift paper="#1f5c3a">…</wfx-gift>`,
      tw: `<div class="wfx-gift min-h-60">…</div>`,
    },
  },
  {
    title: 'Scratch the frost',
    group: 'Delight',
    text: 'Scratch the ice off a pane to read what is underneath. Past halfway the rest melts away. Enter also reveals it.',
    demo: `<div class="wfx-scratch ui-secret ui-wide"><b>Secret Santa</b><span>You drew… the office cat!</span></div>`,
    code: {
      html: `<div class="wfx-scratch">…</div>`,
      react: `<ScratchFrost onReveal={…}>…</ScratchFrost>`,
      wc: `<wfx-scratch threshold="0.5">…</wfx-scratch>`,
      tw: `<div class="wfx-scratch p-8">…</div>`,
    },
  },
  {
    title: 'Snow globe',
    group: 'Delight',
    text: 'Drag the dome to shake it. The snow swirls up, drifts down and piles up again, then the globe goes to sleep.',
    demo: `<div class="wfx-globe" style="--size:190px">${TREE}</div>`,
    code: {
      html: `<div class="wfx-globe">…scene…</div>`,
      react: `<SnowGlobe size={220}>…</SnowGlobe>`,
      wc: `<wfx-globe size="220">…</wfx-globe>`,
      tw: `<div class="wfx-globe [--size:16rem]">…</div>`,
    },
  },
];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function mountUi(grid: HTMLElement, section: HTMLElement, themeBtns: HTMLElement) {
  defineElements();
  for (const it of items) {
    const card = document.createElement('article');
    card.className = 'ui-card';
    card.innerHTML = `
      <header><h3>${it.title}</h3><span class="ui-tag">${it.group}</span></header>
      <p>${esc(it.text)}</p>
      <div class="ui-demo">${it.demo}</div>
      <div class="ui-tabs" role="tablist">${LANGS.map(([k, l], i) => `<button role="tab" data-k="${k}" aria-selected="${i === 0}">${l}</button>`).join('')}</div>
      <pre class="ui-code"><code></code></pre>`;
    const code = card.querySelector('code')!;
    const show = (k: Lang) => {
      code.textContent = it.code[k];
      card.querySelectorAll<HTMLElement>('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.k === k)));
    };
    card.querySelector('.ui-tabs')!.addEventListener('click', (e) => {
      const k = (e.target as HTMLElement).dataset.k as Lang | undefined;
      if (k) show(k);
    });
    show('html');
    grid.appendChild(card);
  }
  enhance(section);

  // The slider drives the progress bar.
  const range = section.querySelector<HTMLInputElement>('#ui-range');
  const prog = section.querySelector<HTMLProgressElement>('#ui-prog');
  range?.addEventListener('input', () => prog && (prog.value = Number(range.value)));

  themeBtns.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).dataset.theme;
    if (!t) return;
    section.classList.toggle('light', t === 'light');
    themeBtns.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === t)));
  });
}
