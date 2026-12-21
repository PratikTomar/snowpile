<p align="center">
  <img src="assets/hero.png" alt="A hand-drawn cabin with real snow piling up on its roof and on the page heading" width="100%">
</p>

<p align="center">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2b6cb0">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-1f9d55">
  <img alt="Snow is about 5.5 kB" src="https://img.shields.io/badge/snow-~5.5_kB-7fd0ff">
  <img alt="TypeScript" src="https://img.shields.io/badge/types-included-3178c6">
</p>

<p align="center">
  <a href="https://snowpile.vercel.app/"><b>▶ Live demo</b></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#effects">Effects</a> ·
  <a href="#winter-ui">Winter UI</a> ·
  <a href="#terminal">Terminal</a> ·
  <a href="#how-it-works">How it works</a>
</p>

Physics winter effects for the web, React and your terminal. Snow lands on your real headings and buttons and **piles up**. Your cursor melts it, and a click knocks it off. There are also icicles that grow and snap, string lights that sway, a crackling pixel fireplace, frost you can wipe away like breath on glass, fireworks, a New Year countdown, and ugly-sweater knit patterns with your name in them.

![Snow piling up on a heading, then melting under the cursor](assets/snow.gif)

```sh
npx snowpile snow --text "Happy 2027"
```

- **Zero dependencies.** Snow alone is about 5.5 kB brotli, and every effect together is about 16 kB. Each effect tree-shakes on its own.
- **One overlay.** Every effect shares one click-through canvas and one animation loop, and pauses with the tab.
- **Polite.** It respects `prefers-reduced-motion`, lowers quality automatically on slow devices, and is safe to import during server rendering.
- **Everywhere.** It works as a script tag, an ES module, React components, a terminal CLI and a Claude Code skill.
- **Winter UI.** Hand-drawn sketch components, frosted glass, knit tabs, knit cards, frozen buttons, ornament toggles, candy-cane progress bars, icy borders, snow caps, gift boxes, scratch-off frost and snow globes. They come as CSS classes, React components, custom elements and a Tailwind plugin.

## Install

### Script tag (any site, no build)

```html
<script src="https://unpkg.com/snowpile@0.3.0/dist/snowpile.global.js"
        data-effects="snow,lights" defer></script>
```

<details>
<summary><b>Optional: protect your site if the CDN is tampered with</b></summary>

The tag above loads a file from unpkg, a public CDN. Subresource Integrity (SRI) makes the browser check that file against a fingerprint and refuse to run it if even one byte differs.

1. Keep the exact version in the URL (`@0.3.0`), so the file never changes.
2. Make the fingerprint:

   ```sh
   curl -sL https://unpkg.com/snowpile@0.3.0/dist/snowpile.global.js | openssl dgst -sha384 -binary | openssl base64 -A
   ```

3. Add it to the tag, after `sha384-`:

   ```html
   <script src="https://unpkg.com/snowpile@0.3.0/dist/snowpile.global.js"
           integrity="sha384-PASTE_THE_HASH_HERE" crossorigin="anonymous"
           data-effects="snow,lights" defer></script>
   ```

You can skip all of this while trying the library out.
</details>

| Attribute | Meaning |
|---|---|
| `data-effects` | Comma list: `snow, icicles, lights, fire, fireworks, frost, aurora` |
| `data-catch` | What snow piles on (default `h1, h2, button, .btn, [data-winter-catch]`) |
| `data-icicles`, `data-lights` | Where to hang icicles and lights |
| `data-ground="true"` | Snow also piles along the bottom of the window |

### npm

```sh
npm i snowpile
```

```js
import { snow, lights } from 'snowpile'

const s = snow({ accumulate: 'h1, button, .card' })
lights({ target: 'nav' })

s.shake()   // knock all the snow off
s.destroy() // remove the effect
```

### React / Next.js

```tsx
'use client'
import { Snow, Lights, Icicles, Fireplace, Countdown } from 'snowpile/react'

export function Winter() {
  return (
    <>
      <Snow accumulate="h1, .card" />
      <Lights />                       {/* across the top of the window */}
      <Countdown className="clock" />  {/* to New Year, ends in fireworks */}
    </>
  )
}

<Icicles><nav>…</nav></Icicles>       // icicles under any element
<Fireplace><footer>…</footer></Fireplace>
```

### Terminal

<img src="assets/terminal.png" alt="Pixel snow settling on Happy 2027 in a terminal" width="600">

```sh
npx snowpile                         # snow with a seasonal greeting
npx snowpile snow --text "Ship it"   # snow piles up on your text, space shakes it off
npx snowpile fire                    # a cozy pixel fireplace
npx snowpile fireworks               # fireworks over a sleeping city
npx snowpile countdown --demo        # snowy countdown, 10 seconds to midnight
npx snowpile lights                  # string lights over the snow
npx snowpile sweater --name Ada      # print an ugly sweater with your name knitted in
```

It uses half-block truecolor pixels, falls back to 256 colours, and supports keys: `←/→` wind, `space` shake, stoke or launch, `f` fireworks, `q` quit. `--snapshot 6` prints a single frame, which works for READMEs and screenshots.

### Claude Code

```sh
/plugin marketplace add PratikTomar/snowpile
/plugin install snowpile@snowpile
```

Then ask for something like *"add snow that piles up on my headings, and lights under the nav"*. The skill finds your framework and wires the effect in.

## Effects

![The playground with every effect and its switch](assets/effects.png)

| Effect | What it does | Call |
|---|---|---|
| **Snow** | Flakes fall at three depths with sway and cursor gusts. Near flakes land on real elements, where the snow settles at an angle of repose and spills off the edges. | `snow({ accumulate })` |
| **Icicles** | They grow under edges and drip, then snap when clicked and shatter at the bottom of the screen. | `icicles({ target })` |
| **String lights** | A Verlet rope that sags between pins, sways in the breeze and swings when your cursor brushes it. Modes are twinkle, chase and steady. | `lights({ target, mode })` |
| **Fireplace** | A cellular pixel fire with embers and warm light. Hover to fan it and click for sparks. | `fireplace({ target })` |
| **Frost** | Hexagonal ice grows in from the window edges. Wipe it away and it grows back. | `frost({ wipe })` |
| **Fireworks** | Peony, ring, willow, palm, crossette and heart bursts, with pooled particles. | `fireworks({ click, auto })` |
| **Countdown** | Counts down to local midnight on 1 January and ends with a fireworks finale. | `countdown({ target })` |
| **Aurora** | Slow curtains of northern light. Best over dark sections. | `aurora({ target })` |
| **Sound** | A crackling fire, cracking ice, popping gifts, crunching snow and distant fireworks, all synthesised. Off until you call it. | `sound({ fire, volume })` |
| **Sweater** | A fair-isle knit pattern with snowflakes, trees, reindeer, hearts and your text. | `sweater(el, { text })` |

<img src="assets/sweater.png" alt="Sweater studio with a name knitted into the pattern" width="100%">

### Snow options

| Option | Default | |
|---|---|---|
| `accumulate` | `'h1, h2, button, .btn, [data-winter-catch]'` | A selector, element(s) or function. Use `false` for no piling. |
| `fit` | `'auto'` | `text` piles snow on the actual text lines, `box` uses the border box, and `auto` chooses by tag. |
| `density` | `200` | Flakes per megapixel |
| `speed` / `wind` | `70` / `0` | px/s |
| `rate` | `1` | How fast snow builds up (5 is a snowstorm) |
| `depth` | `26` | Max pile height in px |
| `melt` / `shake` / `gust` | `true` | Cursor interactions |
| `ground` | `false` | Pile snow along the bottom of the window |
| `outline` | none | Draws a line along the top of settled snow, so it shows on white and pale pages |
| `preload` | `0` | Start with some snow already settled |

Every effect returns `{ pause, resume, destroy }`. Use `setZIndex(n)` to place the overlay under your modals.

## Winter UI

| Frozen button | Gift box | Scratch frost | Snow globe |
|:---:|:---:|:---:|:---:|
| <img src="assets/frozen.gif" alt="A button cracking and shattering its ice" width="200"> | <img src="assets/gift.gif" alt="A gift box unwrapping with confetti" width="200"> | <img src="assets/scratch.gif" alt="Frost scratched off to reveal a message" width="200"> | <img src="assets/globe.gif" alt="A snow globe being shaken" width="200"> |

<details>
<summary>See the gallery</summary>

![Winter UI gallery](assets/ui.png)
</details>

Each one reads as finished with CSS alone, and the optional JS adds the live parts. Form controls stay native (`<input>`, `<progress>`, `<button>`), so labels, forms and keyboards work as usual.

| Group | Class | What it does |
|---|---|---|
| Surface | `wfx-glass` (`--dark`, `--light`) | Frosted glass. `data-frost-edge` grows crystals in from the edges, and `data-wipe` lets the cursor wipe them clear. |
| | `wfx-knit` | A card made of drawn stitches with a ribbed hem. Set `data-palette` to classic, nordic, forest, candy or midnight, and `data-pattern="fairisle"` for a full sweater chart. The text colour picks itself. |
| | `wfx-ice` | A bevelled ice slab whose highlight follows the pointer. |
| Control | `wfx-frozen` | A button sealed in ice. Each press cracks it and the third shatters it (`wfx:crack`, `wfx:shatter`). It refreezes after a few seconds. |
| | `wfx-toggle` | A checkbox switch with a bauble thumb. |
| | `wfx-progress`, `wfx-slider` | A candy-cane `<progress>` and range input. |
| | `wfx-input` | A text field stitched onto a knitted patch. |
| Decor | `wfx-icy` | A frosty border with a unique row of icicles. |
| | `wfx-snowcap` | Lumpy snow resting on top of anything. |
| | `wfx-divider` (`--candy`, `--icicle`) | An `<hr>` as stitches, a candy stripe or icicles. |
| | `wfx-lights` (`--bottom`) | A twinkling garland along an edge. |
| Sketch | `wfx-sketch` | A hand-drawn box. `data-fill` is hachure, cross, zigzag, dots or solid. It redraws itself on hover. |
| | `wfx-sketch-button` (`--solid`), `wfx-sketch-input`, `wfx-check`, `wfx-sketch-progress` | Native controls drawn in pen. |
| | `wfx-mark` | Annotates a few words. `data-mark` is underline, circle, box, highlight, strike or bracket. |
| | `wfx-doodle` | `data-doodle` is pine, snowflake, mitten, mug, gift, star, cabin or skate. |
| Messages | `wfx-tabs` | Knit tabs, built from children with `data-tab="Label"` (`wfx:change`). |
| | `wfx-modal` | A frosted native `<dialog>`. Open it with `data-wfx-open="id"`, close it with `data-wfx-close`. |
| | `toast(message, { duration, action })` | A snow-capped message. |
| Delight | `wfx-snowman` | Build and dress a snowman. `data-build` starts from the first snowball (`wfx:change`). |
| | `wfx-mitten` | Turns the cursor into a mitten. |
| | `wfx-gift` | Click to unwrap. The bow, lid and confetti go, and the content is revealed (`wfx:open`). |
| | `wfx-scratch` | Scratch the frost off to reveal the content, or press Enter (`wfx:reveal`). |
| | `wfx-globe` | A snow globe. Drag it to shake the snow up, and the snow piles up again. |

**HTML and CSS, in any stack:**

```js
import 'snowpile/ui.css'            // or let enhance() inject the styles
import { enhance } from 'snowpile/ui'
enhance()                           // brings every .wfx-* element to life, now and later
```

```html
<div class="wfx-glass" data-frost-edge data-wipe>…</div>
<button class="wfx-frozen">Break the ice</button>
<div class="wfx-gift">Your coupon: WINTER26</div>
```

**Draw your own.** `sketchpad()` is a small seeded sketch engine inspired by [Rough.js](https://roughjs.com), written from scratch so there is still no dependency. It returns SVG strings and runs on the server.

```js
import { sketchpad } from 'snowpile/ui'

sketchpad({ seed: 7 })
  .circle(50, 28, 16, { paper: '#fff' })
  .rect(20, 50, 60, 36, { fill: 'cross' })
  .svg(100, 100)
```

**React:**

```jsx
import { FrostedGlass, FrozenButton, GiftBox, SnowGlobe, OrnamentToggle } from 'snowpile/react'

<FrostedGlass variant="dark" frostEdge wipe>…</FrostedGlass>
<FrozenButton onShatter={() => confetti()}>Break the ice</FrozenButton>
<GiftBox onOpen={track}>Your coupon: WINTER25</GiftBox>
<SnowGlobe size={220}><Cabin /></SnowGlobe>
```

The components are safe for server rendering. Styles are injected on first mount unless `snowpile/ui.css` is already loaded. Refs expose `open()`, `reveal()`, `shake()` and `shatter()`.

**Custom elements:**

```html
<script src="https://unpkg.com/snowpile/dist/snowpile-ui.global.js"></script>
<wfx-snowman hat="beanie" size="240"></wfx-snowman>
<wfx-gift paper="#1f5c3a">…</wfx-gift>
<wfx-globe size="220">…</wfx-globe>
<wfx-toggle name="lights" checked></wfx-toggle>
```

They use light DOM rather than shadow DOM, so your CSS reaches inside them. With a bundler, `import 'snowpile/elements'` registers them.

**Tailwind (v3 and v4):**

```css
@plugin "snowpile/tailwind";               /* v4 */
```
```js
plugins: [require('snowpile/tailwind')]    // v3
```

This adds every `wfx-*` class plus `frost-blur-{sm,md,lg,xl}`, `knit-{palette}`, `candy-stripes`, `snowcap`, `icy-border` and the colours `ice-50…700`, `snow`, `candy`, `pine` and `tinsel`.

Size: one behaviour such as `gift` is under 2 kB brotli. Everything in `snowpile/ui`, including the inlined stylesheet, is about 26 kB.

## How it works

- **Piles** are a 1-D heightmap per text line. Each landing flake deposits a small Gaussian. A relaxation pass moves snow downhill whenever a slope passes the angle of repose, so the snow forms soft mounds and spills off the ends as new flakes. Layout is measured only when something changes, and positions are read each frame, so the snow rides along with scrolling and sticky headers.
- **Terminal snow** is a falling-sand automaton on the text bitmap, so it settles into the crevices of every letter.
- The simulations in `src/sims` have no DOM. The canvas renderer and the terminal renderer share them.

## Develop

```sh
npm i
npm run dev      # playground at site/
npm test
npm run build
```

## Roadmap

Everything from the first roadmap has shipped. Ideas are welcome in the [issues](https://github.com/PratikTomar/snowpile/issues).

MIT © 2026 Pratik Tomar