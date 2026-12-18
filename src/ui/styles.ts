/**
 * Winter UI styles: the single source for `ui.css`, `ensureStyles()` and the
 * Tailwind plugin. Every component reads as finished with CSS alone; the JS
 * behaviours add the live parts on top.
 */
import { SWEATER_PALETTES, inkFor } from '../sims/sweater';
import { type CSSObject, toCss } from './css';
import { garlandSvg, glowSvg, icicleSvg, noiseSvg, snowcapSvg, stitchSvg, svgUrl, crackleSvg } from './gen';

function build(): { base: CSSObject; components: CSSObject } {
  const NOISE = svgUrl(noiseSvg());
  const ICICLES = svgUrl(icicleSvg(60, 26));
  const SNOWCAP = svgUrl(snowcapSvg(240, 18));
  const STITCH = svgUrl(stitchSvg());
  const GARLAND = svgUrl(garlandSvg());
  const GLOW = svgUrl(glowSvg());
  const CRACKLE = svgUrl(crackleSvg());

  const RM = '@media (prefers-reduced-motion: reduce)';
  const FOCUS = { outline: '2px solid var(--wfx-focus)', outlineOffset: '3px' };
  const SPRING = 'cubic-bezier(.34,1.56,.64,1)';

  const candy = (a = 'var(--wfx-candy)', b = 'var(--wfx-candy-2)', s = '.45em') =>
    `repeating-linear-gradient(-45deg,${a} 0 ${s},${b} ${s} calc(${s} * 2))`;
  const GLOSS = 'linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,0) 50%,rgba(0,0,0,.12))';
  const BAUBLE = (c1: string, c2: string) =>
    `radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 8%,rgba(255,255,255,.35) 16%,transparent 34%),radial-gradient(circle at 50% 60%,${c1},${c2} 72%)`;
  /** CSS-only knit: zigzag stitch shading over the background colour. */
  const KNIT_FALLBACK =
    'linear-gradient(135deg,rgba(255,255,255,.09) 25%,transparent 25%),linear-gradient(225deg,rgba(255,255,255,.09) 25%,transparent 25%),linear-gradient(315deg,rgba(0,0,0,.16) 25%,transparent 25%),linear-gradient(45deg,rgba(0,0,0,.16) 25%,transparent 25%)';

  const BLOCK_TAGS = 'wfx-glass,wfx-knit,wfx-ice,wfx-icy,wfx-snowcap,wfx-lights,wfx-gift,wfx-scratch,wfx-progress,wfx-slider,wfx-divider';
  const INLINE_TAGS = 'wfx-frozen,wfx-toggle,wfx-input';

  const base: CSSObject = {
    ':root': {
      '--wfx-ui': '1',
      '--wfx-ice': '#d7eeff',
      '--wfx-ice-deep': '#7fb8e6',
      '--wfx-snow': '#fbfdff',
      '--wfx-candy': '#d7263d',
      '--wfx-candy-2': '#fff4ee',
      '--wfx-pine': '#1f5c3a',
      '--wfx-gold': '#e8b64c',
      '--wfx-focus': '#8fd0ff',
      '--wfx-radius': '16px',
    },
    [BLOCK_TAGS]: { display: 'block' },
    [INLINE_TAGS]: { display: 'inline-block' },
    'wfx-globe': { display: 'inline-grid' },
    '.wfx-sr': {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clip: 'rect(0 0 0 0)',
      whiteSpace: 'nowrap',
    },
    '@keyframes wfx-candy': { to: { backgroundPosition: '0 0,1.27em 0' } },
    '@keyframes wfx-chase': { to: { backgroundPosition: '120px 0' } },
    '@keyframes wfx-swing': {
      '0%': { rotate: '0deg' },
      '30%': { rotate: '-14deg' },
      '60%': { rotate: '8deg' },
      '100%': { rotate: '0deg' },
    },
    '@keyframes wfx-drip': {
      '0%': { opacity: '0', transform: 'translateY(-6px) scale(.3)' },
      '35%': { opacity: '1', transform: 'translateY(-2px) scale(1)' },
      '100%': { opacity: '0', transform: 'translateY(22px) scale(.8)' },
    },
    '@keyframes wfx-shard': {
      '0%': { opacity: '1', transform: 'translate(0,0) rotate(0)' },
      '35%': { opacity: '1', transform: 'translate(calc(var(--dx) * .5),var(--up)) rotate(calc(var(--r) * .4))' },
      '100%': { opacity: '0', transform: 'translate(var(--dx),70px) rotate(var(--r))' },
    },
    '@keyframes wfx-wiggle': {
      '0%,100%': { transform: 'rotate(0)' },
      '20%': { transform: 'rotate(-4deg)' },
      '40%': { transform: 'rotate(3deg)' },
      '60%': { transform: 'rotate(-2deg)' },
    },
    '@keyframes wfx-untie': { to: { transform: 'translate(-50%,-14px) scale(1.4) rotate(40deg)', opacity: '0' } },
    '@keyframes wfx-lid': {
      '0%': { transform: 'translateY(0) rotate(0)' },
      '30%': { transform: 'translateY(6px) rotate(0)' },
      '100%': { transform: 'translate(40px,-150px) rotate(38deg)', opacity: '0' },
    },
    '@keyframes wfx-drop': { to: { transform: 'translateY(30px) scale(.92)', opacity: '0' } },
    '@keyframes wfx-shimmer': { to: { backgroundPosition: '200% 0,0 0' } },
  };

  const knitPalettes: CSSObject = {};
  for (const [name, p] of Object.entries(SWEATER_PALETTES)) {
    knitPalettes[`&[data-palette="${name}"]`] = { '--wfx-knit-bg': p[0], '--wfx-knit-main': p[1], '--wfx-ink': inkFor(p) };
  }

  const components: CSSObject = {
    /* ---------------------------------------------------------------- surfaces */
    '.wfx-glass': {
      '--wfx-blur': '14px',
      position: 'relative',
      isolation: 'isolate',
      borderRadius: 'var(--wfx-radius)',
      color: 'inherit',
      background: `linear-gradient(135deg,rgba(255,255,255,.2),rgba(255,255,255,.06)),${NOISE}`,
      backgroundSize: 'auto,160px',
      WebkitBackdropFilter: 'blur(var(--wfx-blur)) saturate(1.5)',
      backdropFilter: 'blur(var(--wfx-blur)) saturate(1.5)',
      border: '1px solid rgba(255,255,255,.3)',
      boxShadow:
        'inset 0 1px 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.08),inset 0 0 24px rgba(220,240,255,.12),0 12px 32px -14px rgba(0,12,40,.5)',
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: '0',
        zIndex: '-1',
        borderRadius: 'inherit',
        pointerEvents: 'none',
        background:
          'radial-gradient(90% 70% at 0 0,rgba(255,255,255,.32),transparent 45%),radial-gradient(90% 70% at 100% 100%,rgba(220,240,255,.22),transparent 50%)',
      },
      '&--dark': {
        background: `linear-gradient(135deg,rgba(14,22,40,.62),rgba(14,22,40,.42)),${NOISE}`,
        borderColor: 'rgba(190,220,255,.22)',
        color: '#eef5ff',
      },
      '&--light': {
        background: `linear-gradient(135deg,rgba(255,255,255,.72),rgba(240,248,255,.5)),${NOISE}`,
        borderColor: 'rgba(255,255,255,.85)',
        color: '#11233a',
        boxShadow: 'inset 0 1px 0 #fff,0 12px 32px -16px rgba(30,60,110,.35)',
      },
      '& > .wfx-glass__frost': {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        borderRadius: 'inherit',
        pointerEvents: 'none',
        zIndex: '-1',
      },
    },

    '.wfx-knit': {
      '--wfx-knit-bg': SWEATER_PALETTES.classic[0],
      '--wfx-knit-main': SWEATER_PALETTES.classic[1],
      '--wfx-ink': inkFor('classic'),
      position: 'relative',
      overflow: 'hidden',
      borderRadius: '14px',
      color: 'var(--wfx-ink)',
      backgroundColor: 'var(--wfx-knit-bg)',
      backgroundImage: `var(--wfx-knit-url,${KNIT_FALLBACK})`,
      backgroundSize: 'var(--wfx-knit-size,10px 12px)',
      paddingBottom: 'calc(1em + 16px)',
      boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.18),inset 0 2px 10px rgba(255,255,255,.08),0 10px 24px -12px rgba(0,0,0,.55)',
      textShadow: '0 1px 0 rgba(0,0,0,.18)',
      '&::after': {
        content: '""',
        position: 'absolute',
        left: '0',
        right: '0',
        bottom: '0',
        height: '16px',
        pointerEvents: 'none',
        background: 'repeating-linear-gradient(90deg,rgba(0,0,0,.26) 0 3px,rgba(255,255,255,.08) 3px 6px),var(--wfx-knit-bg)',
        boxShadow: 'inset 0 3px 3px -2px rgba(0,0,0,.35)',
      },
      ...knitPalettes,
      '&--fairisle > *': { textShadow: '0 1px 0 var(--wfx-knit-bg),0 0 6px var(--wfx-knit-bg),0 0 12px var(--wfx-knit-bg)' },
    },

    '.wfx-ice': {
      position: 'relative',
      overflow: 'hidden',
      isolation: 'isolate',
      borderRadius: '14px',
      color: '#0d2236',
      background: 'linear-gradient(160deg,rgba(240,250,255,.96),rgba(178,218,246,.9) 45%,rgba(122,180,228,.94))',
      boxShadow:
        'inset 0 2px 0 rgba(255,255,255,.95),inset 0 -8px 16px rgba(40,110,180,.32),inset 0 0 0 1px rgba(255,255,255,.55),0 14px 30px -12px rgba(40,110,180,.6)',
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: '0',
        zIndex: '-1',
        pointerEvents: 'none',
        background: `${CRACKLE} center/100% 100% no-repeat,${NOISE}`,
        opacity: '.7',
      },
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: '0',
        zIndex: '-1',
        pointerEvents: 'none',
        background: 'radial-gradient(260px circle at var(--mx,25%) var(--my,0%),rgba(255,255,255,.75),transparent 62%)',
        mixBlendMode: 'soft-light',
        transition: 'opacity .3s',
      },
    },

    /* ---------------------------------------------------------------- controls */
    '.wfx-frozen': {
      '--wfx-frost-amt': '1',
      position: 'relative',
      isolation: 'isolate',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '.4em',
      font: 'inherit',
      fontWeight: '600',
      lineHeight: '1.2',
      color: '#0d2a44',
      padding: '.8em 1.5em',
      borderRadius: '12px',
      border: '1px solid rgba(255,255,255,.75)',
      background: 'linear-gradient(180deg,#eef8ff,#b6daf5)',
      boxShadow: 'inset 0 1px 0 #fff,inset 0 -3px 0 rgba(70,140,200,.35),0 8px 18px -8px rgba(40,110,180,.7)',
      cursor: 'pointer',
      transition: 'transform .15s,box-shadow .2s,background .4s,color .4s',
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: '0',
        zIndex: '-1',
        borderRadius: 'inherit',
        pointerEvents: 'none',
        background: `radial-gradient(130% 100% at 50% 130%,transparent 50%,rgba(255,255,255,.75)),${NOISE}`,
        boxShadow: 'inset 0 0 12px rgba(255,255,255,.9)',
        opacity: 'var(--wfx-frost-amt)',
        transition: 'opacity .6s',
      },
      '&::after': {
        content: '""',
        position: 'absolute',
        top: '100%',
        left: '28%',
        width: '6px',
        height: '9px',
        borderRadius: '50% 50% 50% 50%/60% 60% 40% 40%',
        background: 'rgba(200,235,255,.95)',
        opacity: '0',
        pointerEvents: 'none',
      },
      '&:hover::before': { opacity: 'calc(var(--wfx-frost-amt) * .55)' },
      '&:hover::after': { animation: 'wfx-drip 1.6s ease-in infinite' },
      '&:active': { transform: 'translateY(1px) scale(.98)' },
      '&:focus-visible': FOCUS,
      '&:disabled': { opacity: '.55', cursor: 'not-allowed' },
      '&.is-shattered,&.is-thawed': {
        color: '#fff',
        background: 'linear-gradient(180deg,#5aa9e6,#2f7fc4)',
        borderColor: 'rgba(255,255,255,.35)',
      },
      '&.is-shattered::before,&.is-thawed::before': { opacity: '0' },
      '&.is-shattered::after,&.is-thawed::after': { animation: 'none' },
      '& > .wfx-frozen__fx': { position: 'absolute', inset: '0', borderRadius: 'inherit', pointerEvents: 'none' },
      '& .wfx-frozen__cracks': {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        borderRadius: 'inherit',
        filter: 'drop-shadow(1px 1px 0 rgba(255,255,255,.95))',
      },
      '& .wfx-frozen__shard': {
        position: 'absolute',
        background: 'linear-gradient(135deg,rgba(255,255,255,.95),rgba(170,215,248,.85))',
        animation: 'wfx-shard .9s cubic-bezier(.25,.6,.45,1) forwards',
      },
    },

    '.wfx-toggle': {
      appearance: 'none',
      WebkitAppearance: 'none',
      position: 'relative',
      width: '3.4em',
      height: '1.9em',
      margin: '0',
      fontSize: 'inherit',
      verticalAlign: 'middle',
      cursor: 'pointer',
      borderRadius: '99px',
      background:
        'radial-gradient(circle,rgba(255,220,140,.35) 0 1.5px,transparent 2px) .35em center/.62em .62em repeat-x,linear-gradient(180deg,#1d5537,#123522)',
      boxShadow: 'inset 0 2px 5px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,255,255,.08)',
      transition: 'background .3s',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: '.17em',
        left: '.17em',
        width: '1.56em',
        height: '1.56em',
        borderRadius: '50%',
        background: BAUBLE('#e94a5d', '#9b1224'),
        boxShadow: '0 2px 4px rgba(0,0,0,.45)',
        transformOrigin: '50% -0.2em',
        transition: `translate .45s ${SPRING},background .3s`,
      },
      '&::after': {
        content: '""',
        position: 'absolute',
        top: '.05em',
        left: '.75em',
        width: '.4em',
        height: '.26em',
        borderRadius: '2px',
        background: 'linear-gradient(#f6da86,#b8862b)',
        transition: `translate .45s ${SPRING}`,
      },
      '&:checked': {
        background:
          'radial-gradient(circle,#ffe39a 0 1.8px,rgba(255,214,120,.45) 2.5px,transparent 4px) .35em center/.62em .62em repeat-x,linear-gradient(180deg,#24683f,#174a2d)',
      },
      '&:checked::before': {
        translate: '1.5em 0',
        background: BAUBLE('#f7cf5c', '#b07a12'),
        animation: 'wfx-swing .7s ease-out',
      },
      '&:checked::after': { translate: '1.5em 0' },
      '&:focus-visible': FOCUS,
      '&:disabled': { opacity: '.5', cursor: 'not-allowed' },
    },

    '.wfx-progress': {
      appearance: 'none',
      WebkitAppearance: 'none',
      display: 'block',
      width: '100%',
      height: '.9em',
      border: '0',
      borderRadius: '99px',
      overflow: 'hidden',
      color: 'var(--wfx-candy)',
      background: 'rgba(255,255,255,.14)',
      boxShadow: 'inset 0 1px 3px rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.06)',
      '&::-webkit-progress-bar': { background: 'transparent' },
      '&::-webkit-progress-value': {
        borderRadius: '99px',
        background: `${GLOSS},${candy()}`,
        animation: 'wfx-candy 1.1s linear infinite',
        transition: 'inline-size .35s ease',
      },
      '&::-moz-progress-bar': {
        borderRadius: '99px',
        background: `${GLOSS},${candy()}`,
        animation: 'wfx-candy 1.1s linear infinite',
      },
      '&:indeterminate': { background: `${GLOSS},${candy()}`, animation: 'wfx-candy 1.1s linear infinite' },
    },

    '.wfx-slider': {
      '--p': '100%',
      appearance: 'none',
      WebkitAppearance: 'none',
      display: 'block',
      width: '100%',
      height: '1.6em',
      margin: '0',
      background: 'transparent',
      cursor: 'pointer',
      '&::-webkit-slider-runnable-track': {
        height: '.55em',
        borderRadius: '99px',
        background: `linear-gradient(90deg,transparent var(--p),rgba(40,52,80,.9) var(--p)),${GLOSS},${candy('var(--wfx-candy)', 'var(--wfx-candy-2)', '.35em')}`,
        boxShadow: 'inset 0 1px 3px rgba(0,0,0,.35)',
      },
      '&::-webkit-slider-thumb': {
        WebkitAppearance: 'none',
        width: '1.35em',
        height: '1.35em',
        marginTop: '-.4em',
        border: '0',
        borderRadius: '50%',
        background: BAUBLE('#3fa86a', '#14502e'),
        boxShadow: '0 2px 5px rgba(0,0,0,.45),0 0 0 2px rgba(255,255,255,.7)',
        transition: 'transform .15s',
      },
      '&:active::-webkit-slider-thumb': { transform: 'scale(1.15)' },
      '&::-moz-range-track': { height: '.55em', borderRadius: '99px', background: 'rgba(40,52,80,.9)' },
      '&::-moz-range-progress': {
        height: '.55em',
        borderRadius: '99px',
        background: `${GLOSS},${candy('var(--wfx-candy)', 'var(--wfx-candy-2)', '.35em')}`,
      },
      '&::-moz-range-thumb': {
        width: '1.35em',
        height: '1.35em',
        border: '0',
        borderRadius: '50%',
        background: BAUBLE('#3fa86a', '#14502e'),
        boxShadow: '0 2px 5px rgba(0,0,0,.45),0 0 0 2px rgba(255,255,255,.7)',
      },
      '&:focus-visible': FOCUS,
    },

    '.wfx-input': {
      font: 'inherit',
      color: '#fff7ea',
      padding: '.7em 1em',
      margin: '6px',
      borderRadius: '12px',
      border: '2px dashed rgba(255,240,220,.7)',
      backgroundColor: 'var(--wfx-knit-bg,#8f1a23)',
      backgroundImage: KNIT_FALLBACK,
      backgroundSize: '10px 12px',
      boxShadow: '0 0 0 5px var(--wfx-knit-bg,#8f1a23),0 0 0 6px rgba(0,0,0,.25),0 8px 18px -8px rgba(0,0,0,.6)',
      caretColor: '#ffc27a',
      outline: 'none',
      transition: 'box-shadow .25s,border-color .25s',
      '&::placeholder': { color: 'rgba(255,240,220,.65)' },
      '&:focus': {
        borderColor: '#fff',
        boxShadow: '0 0 0 5px var(--wfx-knit-bg,#8f1a23),0 0 0 6px rgba(0,0,0,.25),0 0 0 11px rgba(255,170,90,.38),0 0 26px rgba(255,150,70,.35)',
      },
    },

    /* ---------------------------------------------------------- borders & decor */
    '.wfx-icy': {
      position: 'relative',
      borderRadius: 'var(--wfx-radius)',
      border: '1px solid rgba(150,205,245,.75)',
      backgroundColor: 'rgba(150,205,245,.1)',
      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14),inset 0 0 22px rgba(140,200,245,.28),0 0 16px rgba(140,200,245,.22)',
      backgroundImage:
        'radial-gradient(60px 40px at 0 0,rgba(235,248,255,.35),transparent),radial-gradient(60px 40px at 100% 0,rgba(235,248,255,.3),transparent)',
      '&::after': {
        content: '""',
        position: 'absolute',
        left: '12px',
        right: '12px',
        top: 'calc(100% - 1px)',
        height: 'var(--wfx-icicle-h,26px)',
        pointerEvents: 'none',
        background: 'linear-gradient(180deg,rgba(236,248,255,.97),rgba(130,190,240,.85))',
        WebkitMask: `var(--wfx-icicles,${ICICLES}) 0 0/var(--wfx-icicles-size,60px 100%) var(--wfx-icicles-repeat,repeat-x)`,
        mask: `var(--wfx-icicles,${ICICLES}) 0 0/var(--wfx-icicles-size,60px 100%) var(--wfx-icicles-repeat,repeat-x)`,
      },
    },

    '.wfx-snowcap': {
      position: 'relative',
      '&::before': {
        content: '""',
        position: 'absolute',
        zIndex: '1',
        left: '-4px',
        right: '-4px',
        bottom: 'calc(100% - 7px)',
        height: 'var(--wfx-cap-h,18px)',
        pointerEvents: 'none',
        background: `var(--wfx-cap,${SNOWCAP}) 0 100%/var(--wfx-cap-size,240px 100%) var(--wfx-cap-repeat,repeat-x)`,
        filter: 'drop-shadow(0 2px 1.5px rgba(20,50,90,.28))',
      },
    },

    '.wfx-divider': {
      border: '0',
      height: '14px',
      margin: '1.6em 0',
      background: 'var(--wfx-divider-color,#f4ead5)',
      WebkitMask: `${STITCH} center/12px 14px repeat-x`,
      mask: `${STITCH} center/12px 14px repeat-x`,
      '&--candy': {
        height: '10px',
        borderRadius: '99px',
        background: `${GLOSS},${candy('var(--wfx-candy)', 'var(--wfx-candy-2)', '8px')}`,
        WebkitMask: 'none',
        mask: 'none',
      },
      '&--icicle': {
        height: '22px',
        background: 'linear-gradient(180deg,#f1faff,#a9d5f5)',
        WebkitMask: `${ICICLES} 0 0/60px 100% repeat-x`,
        mask: `${ICICLES} 0 0/60px 100% repeat-x`,
      },
    },

    '.wfx-lights': {
      position: 'relative',
      '&::before,&::after': {
        content: '""',
        position: 'absolute',
        zIndex: '2',
        left: '0',
        right: '0',
        top: '-5px',
        height: '28px',
        pointerEvents: 'none',
      },
      '&::before': { background: `${GARLAND} 0 0/120px 28px repeat-x`, opacity: '.85' },
      '&::after': {
        background: `${GLOW} 0 0/120px 28px repeat-x`,
        mixBlendMode: 'screen',
        animation: 'wfx-chase 2.4s steps(4) infinite',
      },
      '&--bottom::before,&--bottom::after': { top: 'auto', bottom: '-23px' },
    },

    /* ---------------------------------------------------------------- delight */
    '.wfx-gift': {
      '--wfx-paper': '#c8283a',
      '--wfx-ribbon': '#e8b64c',
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      minHeight: '210px',
      '& > .wfx-gift__content,& > .wfx-gift__box,& > .wfx-gift__confetti': { gridArea: '1/1' },
      '& > .wfx-gift__content': { transition: `opacity .5s .5s,transform .7s .5s ${SPRING},visibility 0s .5s` },
      '&.is-wrapped:not(.is-open) > .wfx-gift__content': { opacity: '0', visibility: 'hidden', transform: 'scale(.85)', transition: 'none' },
      '& > .wfx-gift__confetti': { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '2' },
      '& .wfx-gift__box': {
        position: 'relative',
        zIndex: '1',
        width: '140px',
        height: '134px',
        padding: '0',
        border: '0',
        background: 'none',
        cursor: 'pointer',
        font: 'inherit',
      },
      '& .wfx-gift__box:hover': { animation: 'wfx-wiggle .6s ease-in-out' },
      '& .wfx-gift__box:focus-visible': { ...FOCUS, borderRadius: '10px' },
      '& .wfx-gift__base,& .wfx-gift__lid': {
        position: 'absolute',
        display: 'block',
        backgroundColor: 'var(--wfx-paper)',
        backgroundImage: 'radial-gradient(circle,rgba(255,255,255,.28) 0 2.5px,transparent 3px)',
        backgroundSize: '16px 16px',
      },
      '& .wfx-gift__base': {
        left: '10px',
        bottom: '0',
        width: '120px',
        height: '86px',
        borderRadius: '4px 4px 8px 8px',
        boxShadow: 'inset 0 10px 10px -6px rgba(0,0,0,.35),inset 0 -6px 10px rgba(0,0,0,.2),0 12px 18px -10px rgba(0,0,0,.6)',
      },
      '& .wfx-gift__lid': {
        left: '0',
        top: '26px',
        width: '140px',
        height: '28px',
        borderRadius: '6px',
        boxShadow: 'inset 0 2px 0 rgba(255,255,255,.25),inset 0 -4px 6px rgba(0,0,0,.25),0 4px 6px -2px rgba(0,0,0,.4)',
      },
      '& .wfx-gift__base::before,& .wfx-gift__lid::before': {
        content: '""',
        position: 'absolute',
        top: '0',
        bottom: '0',
        left: '50%',
        width: '18px',
        translate: '-50% 0',
        background: 'linear-gradient(90deg,rgba(0,0,0,.18),transparent 30%,transparent 70%,rgba(0,0,0,.18)),var(--wfx-ribbon)',
      },
      '& .wfx-gift__bow': {
        position: 'absolute',
        left: '50%',
        bottom: '100%',
        width: '16px',
        height: '14px',
        transform: 'translate(-50%,4px)',
        borderRadius: '5px',
        background: 'var(--wfx-ribbon)',
        boxShadow: 'inset 0 -3px 0 rgba(0,0,0,.2)',
      },
      '& .wfx-gift__bow::before,& .wfx-gift__bow::after': {
        content: '""',
        position: 'absolute',
        bottom: '2px',
        width: '30px',
        height: '22px',
        border: '7px solid var(--wfx-ribbon)',
        borderRadius: '50% 50% 50% 50%/60% 60% 40% 40%',
        boxSizing: 'border-box',
      },
      '& .wfx-gift__bow::before': { right: '10px', rotate: '-22deg' },
      '& .wfx-gift__bow::after': { left: '10px', rotate: '22deg' },
      '&.is-open .wfx-gift__box': { pointerEvents: 'none', animation: 'none' },
      '&.is-open .wfx-gift__bow': { animation: 'wfx-untie .45s ease-in forwards' },
      '&.is-open .wfx-gift__lid': { animation: 'wfx-lid .8s .2s cubic-bezier(.3,.7,.4,1) forwards' },
      '&.is-open .wfx-gift__base': { animation: 'wfx-drop .5s .5s ease-in forwards' },
      [RM]: {
        '&.is-open .wfx-gift__bow,&.is-open .wfx-gift__lid,&.is-open .wfx-gift__base': { animation: 'wfx-drop .3s ease forwards' },
        '& .wfx-gift__box:hover': { animation: 'none' },
      },
    },

    '.wfx-scratch': {
      position: 'relative',
      overflow: 'hidden',
      borderRadius: 'var(--wfx-radius)',
      '& > .wfx-scratch__frost': {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        cursor: 'crosshair',
        touchAction: 'none',
        transition: 'opacity .6s ease',
      },
      '& > .wfx-scratch__frost.is-gone': { opacity: '0', pointerEvents: 'none' },
      '&:focus-visible': FOCUS,
    },

    '.wfx-globe': {
      '--size': '220px',
      display: 'inline-grid',
      justifyItems: 'center',
      rotate: 'var(--wfx-tilt,0deg)',
      transformOrigin: '50% 90%',
      transition: 'rotate .5s cubic-bezier(.3,1.6,.5,1)',
      outline: 'none',
      '& > .wfx-globe__dome': {
        position: 'relative',
        zIndex: '1',
        display: 'grid',
        placeItems: 'center',
        width: 'var(--size)',
        aspectRatio: '1',
        borderRadius: '50%',
        overflow: 'hidden',
        cursor: 'grab',
        touchAction: 'none',
        background: 'radial-gradient(circle at 50% 38%,rgba(170,215,255,.28),rgba(18,36,76,.6) 75%)',
        boxShadow:
          'inset 0 0 0 2px rgba(255,255,255,.35),inset -14px -20px 40px rgba(0,0,0,.35),inset 12px 16px 30px rgba(255,255,255,.18),0 20px 32px -14px rgba(0,0,0,.6)',
      },
      '& > .wfx-globe__dome:active': { cursor: 'grabbing' },
      '& > .wfx-globe__dome::before': {
        content: '""',
        position: 'absolute',
        left: '-10%',
        right: '-10%',
        bottom: '-12%',
        height: '30%',
        borderRadius: '50%',
        background: 'linear-gradient(180deg,#fff,#d6e7f6)',
      },
      '&.is-live > .wfx-globe__dome::before': { display: 'none' },
      '& > .wfx-globe__dome::after': {
        content: '""',
        position: 'absolute',
        zIndex: '3',
        top: '9%',
        left: '15%',
        width: '32%',
        height: '18%',
        borderRadius: '50%',
        rotate: '-32deg',
        pointerEvents: 'none',
        background: 'radial-gradient(closest-side,rgba(255,255,255,.55),transparent)',
      },
      '& .wfx-globe__snow': { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '2', pointerEvents: 'none' },
      '& > .wfx-globe__base': {
        position: 'relative',
        width: 'calc(var(--size) * .8)',
        height: 'calc(var(--size) * .22)',
        marginTop: 'calc(var(--size) * -.08)',
        borderRadius: '10px 10px 22px 22px/10px 10px 34px 34px',
        background: 'linear-gradient(180deg,#8a4a24,#4a230f)',
        boxShadow: 'inset 0 4px 0 rgba(255,255,255,.18),inset 0 -6px 10px rgba(0,0,0,.35),0 12px 20px -10px rgba(0,0,0,.65)',
      },
      '& > .wfx-globe__base::before': {
        content: '""',
        position: 'absolute',
        left: '0',
        right: '0',
        top: '42%',
        height: '5px',
        background: 'linear-gradient(90deg,#9a6b1f,#f3d27a,#9a6b1f)',
      },
      '&:focus-visible > .wfx-globe__dome': { outline: '2px solid var(--wfx-focus)', outlineOffset: '4px' },
    },

    [RM]: {
      // Vendor pseudo-elements stay in their own rules: one unknown selector voids a whole list.
      '.wfx-progress::-webkit-progress-value': { animation: 'none' },
      '.wfx-progress::-moz-progress-bar': { animation: 'none' },
      '.wfx-progress:indeterminate,.wfx-lights::after,.wfx-frozen:hover::after,.wfx-toggle:checked::before,.wfx-gift .wfx-gift__box:hover': {
        animation: 'none',
      },
    },
  };

  return { base, components };
}

let built: ReturnType<typeof build> | null = null;
/**
 * The style objects: `base` (custom properties, keyframes, element display)
 * and `components` (every `.wfx-*` class). Built on first use, so importing a
 * single behaviour does not pay for the stylesheet.
 */
export function styles() {
  return (built ??= build());
}

let cache = '';
/** The complete stylesheet as a string (cached). */
export function cssText(): string {
  const { base, components } = styles();
  return (cache ||= `${toCss(base)}\n${toCss(components)}\n`);
}
