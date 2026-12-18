/**
 * Tailwind CSS plugin (v3 and v4). No dependency on tailwindcss: it exports
 * the `{ handler, config }` shape that `plugin()` would produce.
 *
 *   v4:  @plugin "snowpile/tailwind";
 *   v3:  plugins: [require('snowpile/tailwind')]
 *
 * Adds every `wfx-*` component class (from the same source as `ui.css`) plus
 * utilities: `frost-blur-{sm,md,lg}`, `knit-{palette}`, `candy-stripes`,
 * `snowcap`, `icy-border`, and `ice` / `snow` / `candy` colours.
 */
import { SWEATER_PALETTES, inkFor } from '../sims/sweater';
import { type CSSObject, flatten, group } from './css';
import { styles } from './styles';

type Values = Record<string, string>;
interface PluginApi {
  addBase(css: CSSObject): void;
  addComponents(css: CSSObject): void;
  addUtilities(css: CSSObject): void;
  matchUtilities?(utils: Record<string, (value: string) => CSSObject>, opts?: { values?: Values }): void;
}

export interface WinterTailwindOptions {
  /** Add the `wfx-*` component classes. Default true. */
  components?: boolean;
  /** Add the short utilities. Default true. */
  utilities?: boolean;
}

const BLUR: Values = { DEFAULT: '14px', sm: '6px', md: '14px', lg: '24px', xl: '36px' };
const KNIT_PATTERN =
  'linear-gradient(135deg,rgba(255,255,255,.09) 25%,transparent 25%),linear-gradient(225deg,rgba(255,255,255,.09) 25%,transparent 25%),linear-gradient(315deg,rgba(0,0,0,.16) 25%,transparent 25%),linear-gradient(45deg,rgba(0,0,0,.16) 25%,transparent 25%)';


function handler(o: WinterTailwindOptions) {
  return (api: PluginApi) => {
    const { base, components } = styles();
    const { classes, other } = group(components);
    api.addBase(flatten(base));
    if (Object.keys(other).length) api.addBase(other);
    if (o.components !== false) api.addComponents(classes);
    if (o.utilities === false) return;
    const knitValues: Values = {};
    for (const name of Object.keys(SWEATER_PALETTES)) knitValues[name] = name;
    const frost = (v: string): CSSObject => ({ WebkitBackdropFilter: `blur(${v}) saturate(1.5)`, backdropFilter: `blur(${v}) saturate(1.5)` });
    const knit = (name: string): CSSObject => {
      const p = SWEATER_PALETTES[name] ?? SWEATER_PALETTES.classic;
      return {
        '--wfx-knit-bg': p[0],
        '--wfx-ink': inkFor(p),
        color: 'var(--wfx-ink)',
        backgroundColor: p[0],
        backgroundImage: KNIT_PATTERN,
        backgroundSize: '10px 12px',
      };
    };
    if (api.matchUtilities) {
      api.matchUtilities({ 'frost-blur': frost }, { values: BLUR });
      api.matchUtilities({ knit }, { values: knitValues });
    } else {
      const u: CSSObject = {};
      for (const [k, v] of Object.entries(BLUR)) u[k === 'DEFAULT' ? '.frost-blur' : `.frost-blur-${k}`] = frost(v);
      for (const k of Object.keys(knitValues)) u[`.knit-${k}`] = knit(k);
      api.addUtilities(u);
    }
    api.addUtilities({
      '.candy-stripes': {
        backgroundImage: 'repeating-linear-gradient(-45deg,var(--wfx-candy) 0 .45em,var(--wfx-candy-2) .45em .9em)',
      },
    });
    // Short aliases for the two decor classes (nested parts use `&`, so they carry over).
    api.addUtilities({ '.snowcap': classes['.wfx-snowcap'], '.icy-border': classes['.wfx-icy'] });
  };
}

const config = {
  theme: {
    extend: {
      colors: {
        ice: { 50: '#f1faff', 100: '#e3f3ff', 200: '#cfe9ff', 300: '#a9d5f5', 400: '#7fb8e6', 500: '#4f97d4', 600: '#2f7fc4', 700: '#1f5f99' },
        snow: '#fbfdff',
        candy: { DEFAULT: '#d7263d', light: '#fff4ee' },
        pine: '#1f5c3a',
        tinsel: '#e8b64c',
      },
    },
  },
};

/** Options form: `plugins: [winter({ utilities: false })]` or `@plugin "snowpile/tailwind" { utilities: false; }`. */
function winter(options: WinterTailwindOptions = {}) {
  return { handler: handler(options), config };
}
winter.__isOptionsFunction = true as const;
// Calling `winter()` is optional: Tailwind also reads these when the plugin is passed as is.
winter.handler = handler({});
winter.config = config;

export default winter;
