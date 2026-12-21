---
name: snowpile
description: Add seasonal winter effects and winter UI components to a project with the snowpile package. Use when the user wants snow, snow piling up on headings or buttons, icicles, Christmas or string lights, a fireplace, frost, fireworks, a New Year countdown, an ugly-sweater pattern, frosted glass, knit cards, frozen or snow-capped buttons, icy borders, a gift box or scratch-off coupon reveal, a snow globe, a snowman builder, knit tabs, a frosted modal or toast, a mitten cursor, aurora, winter sounds, hand-drawn or sketchy (Rough.js style) boxes, buttons and annotations, or any Christmas or holiday theming on their website, React or Next.js app, or in their terminal. Also use to write a new snowpile effect.
---

# snowpile

`snowpile` is a dependency-free package of physics winter effects and winter UI components. Live demo: https://snowpile.vercel.app/ · Source: https://github.com/PratikTomar/snowpile Every web effect draws on one shared, click-through canvas (`pointer-events: none`, `aria-hidden`), pauses with the tab, and slows down under `prefers-reduced-motion`. All effects are safe to import during server rendering.

## 1. Detect the stack, then wire it in

Read `package.json` and the entry files first. Match the user's framework and don't add a second one.

| Stack | Do this |
|---|---|
| Plain HTML or no build step | Add `<script src="https://unpkg.com/snowpile@0.3.0" data-effects="snow,lights" defer></script>` before `</body>`. Pin the version. |
| Any bundler (Vite, webpack, Astro islands, Svelte, Vue) | `npm i snowpile`, then call the functions once on the client (in `onMount`/`mounted`, or a client-only script). |
| React / Next.js | `npm i snowpile`, then render the components from `snowpile/react`. In the Next.js App Router, put them in a `'use client'` file and render it once in the root layout. |
| Terminal / CLI tools | `npx snowpile snow --text "..."`. For a Node CLI, they can spawn it or print `npx snowpile sweater --name X`. |

Always keep effects opt-in and easy to remove. Prefer one `winter({...})` call or one `<Snowpile />` client component over code scattered across files.

## 2. API cheat sheet

```js
import { snow, icicles, lights, fireplace, fireworks, frost, countdown, sweater, winter } from 'snowpile'

snow({ accumulate: 'h1, h2, button, [data-winter-catch]', density: 200, wind: 0, rate: 1, ground: false })
icicles({ target: 'nav, header' })          // grow under elements, click to snap
lights({ target: 'nav', edge: 'bottom' })   // no target = across the top of the window
fireplace({ target: 'footer', logs: true }) // no target = along the bottom of the window
fireworks({ click: true, auto: 0 })         // handle.launch(x, y), handle.finale(seconds)
frost({ wipe: 'hover' })                    // ice creeps in from the edges, the cursor wipes it
countdown({ target: '#clock' })             // to the next local 1 January, then a fireworks finale
const worn = sweater('.card', { text: 'HO HO', palette: 'nordic' }) // worn.update(opts) re-knits, worn() restores
aurora({ target: '.dark-hero' })            // northern lights, for dark sections
sound({ fire: true })                       // only after the visitor asks for sound
winter({ snow: true, lights: true, icicles: { target: 'nav' } })
```

Every effect returns a handle with `pause()`, `resume()` and `destroy()`. Snow also has `shake()`, `clear()` and `set(opts)`. Call `setZIndex(n)` if the overlay should sit under a modal or sticky header.

Instead of selectors, elements can opt in with attributes: `data-winter-catch` (snow piles on it) and `data-winter-icicles`.

React:

```tsx
'use client'
import { Snow, Lights, Icicles, Fireplace, Fireworks, Countdown, Frost, Sweater } from 'snowpile/react'

<Snow accumulate="h1, .card" />
<Icicles><nav>…</nav></Icicles>
<Lights><header>…</header></Lights>
<Countdown>{(t) => `${t.days}d ${t.hours}h`}</Countdown>
```

Effects re-start only when their serialisable props change. A `ref` on `<Snow>` and `<Fireworks>` gives you the handle.

Terminal commands: `npx snowpile` followed by `snow`, `fire`, `fireworks`, `countdown`, `lights` or `sweater`. Useful flags: `--text "..."`, `--name Ada`, `--palette candy`, `--demo`, and `--snapshot 6` to print one frame.

## 2b. Winter UI components (`snowpile/ui`)

Prefer these to hand-written festive CSS. Add the class to a native element and the CSS does the rest. `enhance()` adds the live parts.

- In a plain site: `import 'snowpile/ui.css'; import { enhance } from 'snowpile/ui'; enhance()`. With a script tag, add `<script src="https://unpkg.com/snowpile@0.3.0/dist/snowpile-ui.global.js"></script>` and use the `<wfx-*>` elements. With a bundler, `import 'snowpile/elements'` registers them.
- In React: `FrostedGlass`, `KnitCard`, `IceSlab`, `FrozenButton`, `OrnamentToggle`, `CandyProgress`, `CandySlider`, `KnitInput`, `IcyBorder`, `SnowCap`, `WinterDivider`, `LightsBorder`, `GiftBox`, `ScratchFrost` and `SnowGlobe`, all from `snowpile/react`.
- With Tailwind: `@plugin "snowpile/tailwind";` (v4) or `plugins: [require('snowpile/tailwind')]` (v3). This adds `wfx-*` plus `frost-blur-*`, `knit-{palette}`, `candy-stripes`, `snowcap` and `icy-border`.
- Classes: `wfx-glass[--dark|--light]` (`data-frost-edge`, `data-wipe`), `wfx-knit` (`data-palette`, `data-pattern="fairisle"`), `wfx-ice`, `wfx-frozen` (a button), `wfx-toggle` (checkbox), `wfx-progress`, `wfx-slider`, `wfx-input`, `wfx-icy`, `wfx-snowcap`, `wfx-divider[--candy|--icicle]` (hr), `wfx-lights[--bottom]`, `wfx-gift`, `wfx-scratch` and `wfx-globe`.
- Sketch (hand-drawn): `wfx-sketch` (`data-fill="hachure|cross|zigzag|dots|solid"`), `wfx-sketch-button[--solid]`, `wfx-sketch-input`, `wfx-check`, `wfx-sketch-progress`, `wfx-mark` (`data-mark="underline|circle|box|highlight|strike|bracket"`), `wfx-doodle` (`data-doodle="pine|snowflake|mitten|mug|gift|star|cabin|skate"`). Draw custom scenes with `sketchpad()` from `snowpile/ui`. React: `Sketch`, `SketchButton`, `SketchInput`, `SketchCheck`, `SketchProgress`, `Mark`, `Doodle`.
- Also: `wfx-tabs` (children with `data-tab="Label"`), `<dialog class="wfx-modal" id="x">` opened by `data-wfx-open="x"`, `toast(message, { action })`, `wfx-snowman`, `wfx-mitten`. React: `KnitTabs`, `FrostedModal`, `toast`, `Snowman`, `MittenCursor`, `Aurora`, `Sound`.
- On white or pale pages pass `outline: '#1d2a33'` to `snow()`, or white snow will not show.
- Events: `wfx:change`, `wfx:crack`, `wfx:shatter`, `wfx:open` and `wfx:reveal`.
- Keep controls native, so labels and forms keep working. Use `wfx-glass--light` on light pages.

## 3. Good defaults to suggest

- **Landing page:** snow piling up on `h1` and buttons, plus lights under the nav.
- **Footer:** `fireplace({ target: 'footer', logs: true })` with the footer at least 200px tall.
- **New Year:** `countdown({ target: '#clock' })`, where `#clock` is a big tabular-nums heading.
- **Promo or coupon:** `wfx-gift` or `wfx-scratch` around the code. **CTA:** `wfx-snowcap` on the main button.
- Don't enable `frost` and heavy `fireworks.auto` by default on content pages, because they cover text.

## 4. Writing a new effect

Effects are a pure simulation in `src/sims/` plus a thin renderer in `src/web/effects/`:

```ts
import { type Effect, isBrowser, makeHandle, noopHandle } from '../stage'

export function aurora(opts = {}) {
  if (!isBrowser()) return noopHandle({})
  const effect: Effect = {
    layer: 1,                 // draw order: fire 3, icicles 4, snow 5, lights 6, frost 10
    update(dt, stage) {},     // advance the sim; stage.w/h, stage.pointer, stage.reduced, stage.quality
    draw(ctx, stage) {},      // ctx is already scaled for devicePixelRatio
    down(x, y, ev) {},        // optional pointerdown (the overlay never blocks clicks)
  }
  return makeHandle(effect, {})
}
```

Rules: keep sims free of the DOM so the terminal (`src/term/scenes.ts`) can reuse them. Use pooled typed arrays for particles, scale work by `stage.quality`, and slow down when `stage.reduced` is set. Add a vitest for the sim.
