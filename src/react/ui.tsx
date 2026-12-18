/**
 * React wrappers for the Winter UI components. Each renders the native element
 * with its `wfx-*` class (so server HTML is already styled when `ui.css` is
 * loaded) and starts the live behaviour after mount. Styles are injected on
 * first use if `snowpile/ui.css` is not on the page.
 */
import * as React from 'react';
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ProgressHTMLAttributes,
  type ReactNode,
  createElement as h,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import type { SweaterPalette, SWEATER_PALETTES } from '../sims/sweater';
import { ensureStyles } from '../ui/inject';
import { type BehaviorName, release, run, use } from '../ui/registry';
import type { Behavior } from '../ui/behaviors/util';
import type { FrozenHandle, FrozenOptions } from '../ui/behaviors/frozen';
import type { GiftHandle, GiftOptions } from '../ui/behaviors/gift';
import type { GlobeHandle, GlobeOptions } from '../ui/behaviors/globe';
import type { ScratchHandle, ScratchOptions } from '../ui/behaviors/scratch';
import type { GlassOptions } from '../ui/behaviors/glass';
import type { KnitOptions } from '../ui/behaviors/knit';

const useInsertion: typeof useEffect = (React as { useInsertionEffect?: typeof useEffect }).useInsertionEffect ?? useEffect;
const useStyles = () => useInsertion(() => ensureStyles(), []);
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Start behaviour `name` on the ref'd element; restart when `deps` change. */
function useBehavior<H extends Behavior>(name: BehaviorName, opts: object, deps: unknown[]) {
  useStyles();
  const el = useRef<HTMLElement>(null);
  const handle = useRef<H | null>(null);
  const o = useRef(opts);
  o.current = opts;
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    handle.current = use(node, name, () => run(name, node, o.current) as H);
    return () => {
      release(node, name);
      handle.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return [el, handle] as const;
}

/** Subscribe to a `wfx:*` DOM event with the latest callback. */
function useEvent(el: React.RefObject<HTMLElement | null>, name: string, cb?: (e: Event) => void) {
  const fn = useRef(cb);
  fn.current = cb;
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const l = (e: Event) => fn.current?.(e);
    node.addEventListener(name, l);
    return () => node.removeEventListener(name, l);
  }, [el, name]);
}

type Box = Omit<HTMLAttributes<HTMLElement>, 'color'> & { as?: string; children?: ReactNode };

/* ------------------------------------------------------------------ surfaces */

export type FrostedGlassProps = Box & GlassOptions & { variant?: 'dark' | 'light' };

/** Frosted glass panel. `frostEdge` grows crystals in from the edges; `wipe` lets the cursor clear them. */
export function FrostedGlass({ as = 'div', variant, frostEdge, wipe, reach, color, seed, className, ...rest }: FrostedGlassProps) {
  const [ref] = useBehavior('glass', { frostEdge, wipe, reach, color, seed }, [frostEdge, wipe, reach, color, seed]);
  return h(as, { ref, className: cx('wfx-glass', variant && `wfx-glass--${variant}`, className), ...rest });
}

export type KnitCardProps = Box & KnitOptions;

/** A card knitted from real stitches, with a ribbed hem. Text colour adapts to the palette. */
export function KnitCard({ as = 'div', palette, pattern, stitch, text, seed, className, ...rest }: KnitCardProps) {
  const pkey = Array.isArray(palette) ? palette.join() : palette;
  const [ref] = useBehavior('knit', { palette, pattern, stitch, text, seed }, [pkey, pattern, stitch, text, seed]);
  return h(as, {
    ref,
    className: cx('wfx-knit', pattern === 'fairisle' && 'wfx-knit--fairisle', className),
    'data-palette': typeof palette === 'string' ? palette : undefined,
    ...rest,
  });
}

/** A slab of ice with a bevel, faint cracks and a highlight that follows the pointer. */
export function IceSlab({ as = 'div', className, ...rest }: Box) {
  const [ref] = useBehavior('ice', {}, []);
  return h(as, { ref, className: cx('wfx-ice', className), ...rest });
}

/* ------------------------------------------------------------------ controls */

export type FrozenButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  FrozenOptions & { onCrack?: (e: Event) => void; onShatter?: (e: Event) => void };
export type FrozenButtonRef = FrozenHandle & { button: HTMLButtonElement | null };

/** A button sealed in ice: each press cracks it, the last one shatters it. It refreezes. */
export const FrozenButton = forwardRef<FrozenButtonRef, FrozenButtonProps>(function FrozenButton(
  { hits, refreeze, seed, onCrack, onShatter, className, children, type = 'button', ...rest },
  ref,
) {
  const [el, hd] = useBehavior<FrozenHandle>('frozen', { hits, refreeze, seed }, [hits, refreeze, seed]);
  useEvent(el, 'wfx:crack', onCrack);
  useEvent(el, 'wfx:shatter', onShatter);
  useImperativeHandle(
    ref,
    () => ({
      get button() {
        return el.current as HTMLButtonElement | null;
      },
      shatter: () => hd.current?.shatter(),
      thaw: () => hd.current?.thaw(),
      freeze: () => hd.current?.freeze(),
      destroy: () => hd.current?.destroy(),
    }),
    [],
  );
  return h(
    'button',
    { ref: el, type, className: cx('wfx-frozen', className), ...rest },
    children,
    h('span', { className: 'wfx-frozen__fx', 'aria-hidden': true }),
  );
});

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

/** A switch with a bauble for a thumb. A native checkbox underneath. */
export const OrnamentToggle = forwardRef<HTMLInputElement, InputProps>(function OrnamentToggle({ className, ...rest }, ref) {
  useStyles();
  return h('input', { ref, type: 'checkbox', role: 'switch', className: cx('wfx-toggle', className), ...rest });
});

/** A candy-cane progress bar (native `<progress>`; leave `value` out for indeterminate). */
export const CandyProgress = forwardRef<HTMLProgressElement, ProgressHTMLAttributes<HTMLProgressElement>>(function CandyProgress(
  { className, ...rest },
  ref,
) {
  useStyles();
  return h('progress', { ref, className: cx('wfx-progress', className), ...rest });
});

/** A range slider with a candy track and a bauble thumb (native `<input type="range">`). */
export const CandySlider = forwardRef<HTMLInputElement, InputProps>(function CandySlider({ className, style, ...rest }, ref) {
  const [el] = useBehavior('slider', {}, []);
  useImperativeHandle(ref, () => el.current as HTMLInputElement, []);
  const { value, min = 0, max = 100 } = rest;
  const p = value !== undefined ? ((Number(value) - Number(min)) / (Number(max) - Number(min) || 1)) * 100 : undefined;
  const st = p !== undefined ? ({ ...style, '--p': `${p}%` } as CSSProperties) : style;
  return h('input', { ref: el, type: 'range', className: cx('wfx-slider', className), style: st, ...rest });
});

export type KnitInputProps = InputHTMLAttributes<HTMLInputElement> & { palette?: keyof typeof SWEATER_PALETTES | SweaterPalette };

/** A text input stitched onto a knitted patch. */
export const KnitInput = forwardRef<HTMLInputElement, KnitInputProps>(function KnitInput({ className, style, palette, ...rest }, ref) {
  useStyles();
  const bg = Array.isArray(palette) ? palette[0] : undefined;
  const st = bg ? ({ ...style, '--wfx-knit-bg': bg } as CSSProperties) : style;
  return h('input', { ref, className: cx('wfx-input', className), 'data-palette': typeof palette === 'string' ? palette : undefined, style: st, ...rest });
});

/* ----------------------------------------------------------- borders & decor */

/** A frosty border with icicles hanging from the bottom edge. */
export function IcyBorder({ as = 'div', length, seed, className, ...rest }: Box & { length?: number; seed?: number }) {
  const [ref] = useBehavior('icy', { length, seed }, [length, seed]);
  return h(as, { ref, className: cx('wfx-icy', className), ...rest });
}

/** A lumpy cap of snow resting on top of the element. */
export function SnowCap({ as = 'div', depth, seed, className, ...rest }: Box & { depth?: number; seed?: number }) {
  const [ref] = useBehavior('snowcap', { depth, seed }, [depth, seed]);
  return h(as, { ref, className: cx('wfx-snowcap', className), ...rest });
}

/** A twinkling garland of string lights along the top (or bottom) edge. CSS only. */
export function LightsBorder({ as = 'div', position, className, ...rest }: Box & { position?: 'top' | 'bottom' }) {
  useStyles();
  return h(as, { className: cx('wfx-lights', position === 'bottom' && 'wfx-lights--bottom', className), ...rest });
}

/** An `<hr>` as a row of knit stitches, a candy stripe or icicles. */
export function WinterDivider({ variant = 'knit', className, ...rest }: HTMLAttributes<HTMLHRElement> & { variant?: 'knit' | 'candy' | 'icicle' }) {
  useStyles();
  return h('hr', { className: cx('wfx-divider', variant !== 'knit' && `wfx-divider--${variant}`, className), ...rest });
}

/* ------------------------------------------------------------------ delight */

export type GiftBoxProps = Omit<Box, 'as'> & GiftOptions & { onOpen?: (e: Event) => void };

/** A wrapped present. Click it to unwrap the children (with confetti). */
export const GiftBox = forwardRef<GiftHandle | null, GiftBoxProps>(function GiftBox(
  { paper, ribbon, label = 'Open gift', confetti, onOpen, className, style, children, ...rest },
  ref,
) {
  const [el, hd] = useBehavior<GiftHandle>('gift', { confetti }, [confetti]);
  useEvent(el, 'wfx:open', onOpen);
  useImperativeHandle(ref, () => ({
    open: () => hd.current?.open(),
    close: () => hd.current?.close(),
    get opened() {
      return !!hd.current?.opened;
    },
    destroy: () => hd.current?.destroy(),
  }), []);
  const st = { ...style, ...(paper && { '--wfx-paper': paper }), ...(ribbon && { '--wfx-ribbon': ribbon }) } as CSSProperties;
  return h(
    'div',
    { ref: el, className: cx('wfx-gift', 'is-wrapped', className), style: st, ...rest },
    h('div', { className: 'wfx-gift__content' }, children),
    h(
      'button',
      { type: 'button', className: 'wfx-gift__box', 'aria-label': label, 'aria-expanded': false },
      h('span', { className: 'wfx-gift__base' }),
      h('span', { className: 'wfx-gift__lid' }, h('span', { className: 'wfx-gift__bow' })),
    ),
    h('canvas', { className: 'wfx-gift__confetti', 'aria-hidden': true }),
  );
});

export type ScratchFrostProps = Omit<Box, 'as'> & ScratchOptions & { onReveal?: (e: Event) => void };

/** Content hidden under frost. Scratch it off (or press Enter) to reveal it. */
export const ScratchFrost = forwardRef<ScratchHandle | null, ScratchFrostProps>(function ScratchFrost(
  { threshold, brush, label, seed, onReveal, className, children, ...rest },
  ref,
) {
  const [el, hd] = useBehavior<ScratchHandle>('scratch', { threshold, brush, label, seed }, [threshold, brush, label, seed]);
  useEvent(el, 'wfx:reveal', onReveal);
  useImperativeHandle(ref, () => ({
    reveal: () => hd.current?.reveal(),
    reset: () => hd.current?.reset(),
    get progress() {
      return hd.current?.progress ?? 0;
    },
    destroy: () => hd.current?.destroy(),
  }), []);
  return h(
    'div',
    { ref: el, className: cx('wfx-scratch', className), ...rest },
    children,
    h('canvas', { className: 'wfx-scratch__frost', 'aria-hidden': true }),
    h('span', { className: 'wfx-sr' }),
  );
});

export type SnowGlobeProps = Omit<Box, 'as'> & GlobeOptions & { size?: number | string };

/** A snow globe around the children. Drag it, or press Enter, to shake it. */
export const SnowGlobe = forwardRef<GlobeHandle | null, SnowGlobeProps>(function SnowGlobe(
  { size, flakes, motion, seed, className, style, children, ...rest },
  ref,
) {
  const [el, hd] = useBehavior<GlobeHandle>('globe', { flakes, motion, seed }, [flakes, motion, seed]);
  useImperativeHandle(ref, () => ({ shake: (s?: number) => hd.current?.shake(s), destroy: () => hd.current?.destroy() }), []);
  const st = (size !== undefined ? { ...style, '--size': typeof size === 'number' ? `${size}px` : size } : style) as CSSProperties;
  return h(
    'div',
    { ref: el, className: cx('wfx-globe', className), style: st, ...rest },
    h('div', { className: 'wfx-globe__dome' }, children, h('canvas', { className: 'wfx-globe__snow', 'aria-hidden': true })),
    h('div', { className: 'wfx-globe__base', 'aria-hidden': true }),
    h('span', { className: 'wfx-sr' }),
  );
});
