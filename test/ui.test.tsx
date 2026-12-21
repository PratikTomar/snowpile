import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { toCss, flatten, group, type CSSObject } from '../src/ui/css';
import { cssText, styles } from '../src/ui/styles';
import { Coverage, crackPaths, icicleRow, snowcapPath, svgUrl, icicleSvg } from '../src/ui/gen';
import { createRng } from '../src/core/rng';
import winter from '../src/ui/tailwind';
import { DOODLES, SNOWMAN_PARTS, doodleSvg, snowmanSvg, toast, enhance, ensureStyles, defineElements } from '../src/ui/index';
import { sweater } from '../src/index';
import {
  CandyProgress,
  CandySlider,
  FrostedGlass,
  FrozenButton,
  GiftBox,
  IceSlab,
  IcyBorder,
  Doodle,
  FrostedModal,
  KnitCard,
  KnitInput,
  KnitTabs,
  Mark,
  MittenCursor,
  Sketch,
  SketchButton,
  SketchCheck,
  SketchInput,
  SketchProgress,
  Snowman,
  LightsBorder,
  OrnamentToggle,
  ScratchFrost,
  SnowCap,
  SnowGlobe,
  WinterDivider,
} from '../src/react/index';

/** All numbers in an SVG path. */
const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
/** x,y pairs of a path made of M/L/H/V/Q commands with absolute coordinates. */
function points(d: string): [number, number][] {
  const out: [number, number][] = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = nums(args);
    if (cmd === 'H') x = n[0];
    else if (cmd === 'V') y = n[0];
    else for (let i = 0; i + 1 < n.length; i += 2) [x, y] = [n[i], n[i + 1]];
    out.push([x, y]);
  }
  return out;
}

describe('css serializer', () => {
  const src: CSSObject = {
    '.a,.b': {
      color: 'red',
      WebkitBackdropFilter: 'blur(2px)',
      '--x': '1',
      '&--dark': { color: 'black' },
      '&:hover > .c': { opacity: '1' },
      '.d': { margin: ['0', '1px'] },
      '@media (min-width: 1px)': { color: 'blue', '&::after': { content: '""' } },
    },
    '@keyframes spin': { to: { rotate: '1turn' } },
  };
  it('nests, prefixes, suffixes and wraps at-rules', () => {
    const css = toCss(src);
    expect(css).toContain('.a,.b{color:red;-webkit-backdrop-filter:blur(2px);--x:1}');
    expect(css).toContain('.a--dark,.b--dark{color:black}');
    expect(css).toContain('.a:hover > .c,.b:hover > .c{opacity:1}');
    expect(css).toContain('.a .d,.b .d{margin:0;margin:1px}');
    expect(css).toContain('@media (min-width: 1px){.a,.b{color:blue}}');
    expect(css).toContain('@media (min-width: 1px){.a::after,.b::after{content:""}}');
    expect(css).toContain('@keyframes spin{to{rotate:1turn}}');
  });
  it('flattens nesting for CSS-in-JS consumers', () => {
    const f = flatten(src);
    expect(Object.keys(f)).toContain('.a--dark,.b--dark');
    expect((f['@media (min-width: 1px)'] as CSSObject)['.a::after,.b::after']).toEqual({ content: '""' });
    expect(f['@keyframes spin']).toEqual({ to: { rotate: '1turn' } });
    for (const k of Object.keys(f)) expect(k.includes('&')).toBe(false);
  });
  it('the stylesheet covers every component and has no bad values', () => {
    const css = cssText();
    for (const c of ['glass', 'knit', 'ice', 'frozen', 'toggle', 'progress', 'slider', 'input', 'icy', 'snowcap', 'divider', 'lights', 'gift', 'scratch', 'globe', 'tabs', 'modal', 'toast', 'mitten', 'sketch', 'sketch-button', 'sketch-input', 'sketch-progress', 'check', 'mark', 'doodle', 'snowman'])
      expect(css).toContain(`.wfx-${c}`);
    expect(css).toContain('--wfx-ui:1');
    expect(css).not.toMatch(/undefined|NaN|\[object/);
    expect(css).toContain('prefers-reduced-motion');
  });
});

describe('shape generators', () => {
  it('cracks stay inside the button and are seeded', () => {
    const a = crackPaths(createRng(5), 40, 20, 120, 44, 7);
    const b = crackPaths(createRng(5), 40, 20, 120, 44, 7);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(7);
    for (const c of a) for (const [x, y] of points(c.d)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(120);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(44);
    }
  });
  it('icicles and snow caps stay in bounds', () => {
    for (const seed of [1, 2, 3, 99]) {
      for (const [x, y] of points(icicleRow(300, 26, createRng(seed)))) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(300);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(26);
      }
      for (const [x, y] of points(snowcapPath(200, 18, createRng(seed)))) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(200);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(18);
      }
    }
    expect(icicleRow(300, 26, createRng(4))).toBe(icicleRow(300, 26, createRng(4)));
  });
  it('svg data URLs are CSS safe', () => {
    const u = svgUrl(icicleSvg(60, 26));
    expect(u.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(u.slice(5, -2)).not.toMatch(/["#<>]/);
  });
  it('coverage counts scratched cells', () => {
    const c = new Coverage(120, 60, 12);
    expect(c.fraction()).toBe(0);
    c.line(0, 30, 120, 30, 14);
    expect(c.fraction()).toBeGreaterThan(0.15);
    expect(c.fraction()).toBeLessThanOrEqual(0.6);
    for (let y = 0; y <= 60; y += 10) c.line(0, y, 120, y, 14);
    expect(c.fraction()).toBe(1);
  });
});

describe('doodles and snowman', () => {
  it('draws every doodle, the same way each time', () => {
    for (const n of DOODLES) {
      const s = doodleSvg(n);
      expect(s, n).toBe(doodleSvg(n));
      expect(s, n).not.toMatch(/NaN|undefined|Infinity/);
      expect(s, n).not.toBe(doodleSvg(n, { seed: 77 }));
    }
  });
  it('draws every look, and only as many balls as asked for', () => {
    for (const [part, looks] of Object.entries(SNOWMAN_PARTS))
      for (const l of looks) expect(snowmanSvg({ [part]: l }), `${part} ${l}`).not.toMatch(/NaN|undefined/);
    for (const balls of [0, 1, 2, 3]) expect(snowmanSvg({ balls }).split('data-ball').length - 1).toBe(balls);
    expect(snowmanSvg({ balls: 2 })).not.toContain('data-part');
    expect(snowmanSvg({ interactive: true })).toContain('aria-label="Change hat, now top"');
    expect(snowmanSvg()).not.toContain('role="button"');
    // Unknown looks fall back to the default and never reach the markup.
    const evil = '"><img src=x onerror=alert(1)>';
    for (const part of Object.keys(SNOWMAN_PARTS)) expect(snowmanSvg({ [part]: evil, interactive: true } as never)).toBe(snowmanSvg({ interactive: true }));
  });
  it('changing one part leaves the others untouched', () => {
    const nose = (s: string) => /data-part="nose".*?<\/g>/.exec(s)![0];
    expect(nose(snowmanSvg({ hat: 'top' }))).toBe(nose(snowmanSvg({ hat: 'bucket' })));
  });
});

describe('tailwind plugin', () => {
  const run = (plugin: { handler: (api: never) => void }) => {
    const seen: Record<string, CSSObject> = {};
    const add = (o: CSSObject) => Object.assign(seen, o);
    const matched: Record<string, Record<string, string>> = {};
    plugin.handler({
      addBase: add,
      addComponents: add,
      addUtilities: add,
      matchUtilities: (u: Record<string, (v: string) => CSSObject>, o: { values: Record<string, string> }) => {
        for (const [k, fn] of Object.entries(u)) {
          matched[k] = o.values;
          for (const v of Object.values(o.values)) fn(v);
        }
      },
    } as never);
    return { seen, matched };
  };
  it('registers every component class, flat, plus the utilities', () => {
    const { seen, matched } = run(winter);
    const { classes } = group(styles().components);
    for (const k of Object.keys(classes)) expect(seen[k], k).toBeDefined();
    for (const c of ['glass', 'knit', 'ice', 'frozen', 'toggle', 'progress', 'slider', 'input', 'icy', 'snowcap', 'divider', 'lights', 'gift', 'scratch', 'globe', 'tabs', 'modal', 'toast', 'mitten', 'sketch', 'sketch-button', 'sketch-input', 'sketch-progress', 'check', 'mark', 'doodle', 'snowman'])
      expect(seen[`.wfx-${c}`], c).toBeDefined();
    // Tailwind v4: every top-level key of components/utilities is a single class.
    const classKeys = Object.keys(seen).filter((k) => k.startsWith('.'));
    for (const k of classKeys) expect(k, k).toMatch(/^\.[a-z][\w-]*$/);
    expect(seen['.candy-stripes']).toBeDefined();
    expect((seen['.snowcap'] as CSSObject)['&::before']).toBeDefined();
    expect((seen['.icy-border'] as CSSObject)['&::after']).toBeDefined();
    expect((seen['.wfx-gift'] as CSSObject)['& .wfx-gift__box']).toBeDefined();
    expect(Object.keys(matched)).toEqual(['frost-blur', 'knit']);
    expect(matched.knit.candy).toBe('candy');
    expect(winter.__isOptionsFunction).toBe(true);
    expect(winter().config.theme.extend.colors.ice[300]).toBeDefined();
  });
  it('options turn parts off', () => {
    const { seen } = run(winter({ components: false, utilities: false }));
    expect(seen['.wfx-glass']).toBeUndefined();
    expect(seen['.candy-stripes']).toBeUndefined();
    expect(seen[':root']).toBeDefined();
  });
});

describe('server safety', () => {
  it('DOM entry points are inert without a DOM', () => {
    expect(() => ensureStyles()).not.toThrow();
    expect(() => defineElements()).not.toThrow();
    expect(() => enhance().destroy()).not.toThrow();
    expect(() => toast('hi').close()).not.toThrow();
    const s = sweater('#x');
    expect(typeof s).toBe('function');
    expect(typeof s.update).toBe('function');
    expect(() => s.update({ palette: 'candy' })).not.toThrow();
  });

  it('renders every React UI component', () => {
    const html = renderToString(
      <>
        <FrostedGlass variant="dark" frostEdge wipe>
          glass
        </FrostedGlass>
        <KnitCard palette="candy">knit</KnitCard>
        <IceSlab>ice</IceSlab>
        <FrozenButton>Press</FrozenButton>
        <OrnamentToggle defaultChecked aria-label="t" />
        <CandyProgress value={40} max={100} />
        <CandySlider defaultValue={20} aria-label="s" />
        <KnitInput placeholder="name" />
        <IcyBorder>icy</IcyBorder>
        <SnowCap>cap</SnowCap>
        <LightsBorder position="bottom">lights</LightsBorder>
        <WinterDivider variant="candy" />
        <KnitTabs label="Wool" selected={1} items={[{ label: 'One', content: 'first' }, { label: 'Two', content: 'second' }]} />
        <FrostedModal>dialog</FrostedModal>
        <MittenCursor>mitten</MittenCursor>
        <Sketch fill="hachure">box</Sketch>
        <SketchButton fill="solid">Go</SketchButton>
        <SketchInput aria-label="i" />
        <SketchCheck type="radio" aria-label="r" />
        <SketchProgress value={3} max={10} />
        <Mark type="circle">word</Mark>
        <Doodle name="pine" size={40} />
        <Snowman hat="bucket" size={200} />
        <GiftBox paper="#123456">
          <p>present</p>
        </GiftBox>
        <ScratchFrost>
          <p>secret</p>
        </ScratchFrost>
        <SnowGlobe size={180}>
          <span>tree</span>
        </SnowGlobe>
      </>,
    );
    for (const c of ['<div role="tabpanel">second</div>', '<dialog class="wfx-modal">', 'wfx-mitten', 'wfx-sketch-button--solid', 'wfx-sketch-input', 'type="radio"', 'wfx-sketch-progress', 'data-mark="circle"', '--size:40px', 'data-part="hat"', 'wfx-glass wfx-glass--dark', 'wfx-knit', 'data-palette="candy"', 'wfx-ice', 'wfx-frozen', 'wfx-toggle', 'role="switch"', 'wfx-progress', 'wfx-slider', 'wfx-input', 'wfx-icy', 'wfx-snowcap', 'wfx-lights wfx-lights--bottom', 'wfx-divider wfx-divider--candy', 'wfx-gift is-wrapped', 'aria-expanded="false"', '<p>present</p>', 'wfx-scratch', '<p>secret</p>', 'wfx-globe__dome', '--size:180px', '--wfx-paper:#123456'])
      expect(html).toContain(c);
  });
});
