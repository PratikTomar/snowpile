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
import type { MittenOptions } from '../ui/behaviors/mitten';
import type { ModalHandle, ModalOptions } from '../ui/behaviors/modal';
import type { MarkOptions, SketchOptions } from '../ui/behaviors/sketch';
import type { SnowmanHandle, SnowmanOptions } from '../ui/behaviors/snowman';
import type { TabsHandle, TabsOptions } from '../ui/behaviors/tabs';
import { type DoodleName, doodleSvg } from '../ui/doodles';
import { type SnowmanLook, snowmanSvg } from '../ui/snowman';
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
export function WinterDivider({ variant = 'knit', className, ...rest }: HTMLAttributes<HTMLHRElement> & { variant?: 'knit' | 'candy' | 'icicle' | 'pen' }) {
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

/* ------------------------------------------------------- tabs, modal, cursor */

export type KnitTabsProps = Omit<Box, 'as' | 'children' | 'onChange'> &
  TabsOptions & { items: { label: ReactNode; content: ReactNode }[]; onChange?: (index: number) => void };

/** Tabs with a knitted active tab and a ribbed hem. Arrow keys, Home and End work. */
export const KnitTabs = forwardRef<TabsHandle | null, KnitTabsProps>(function KnitTabs({ items, selected = 0, label, onChange, className, ...rest }, ref) {
  const [el, hd] = useBehavior<TabsHandle>('tabs', { selected, label }, [items.length, selected, label]);
  useEvent(el, 'wfx:change', (e) => onChange?.((e as CustomEvent<{ index: number }>).detail.index));
  useImperativeHandle(ref, () => ({
    select: (i: number) => hd.current?.select(i),
    get selected() {
      return hd.current?.selected ?? selected;
    },
    destroy: () => hd.current?.destroy(),
  }), []);
  // The behaviour owns `hidden` and `aria-selected` after mount; these are the server's first paint.
  const first = useRef(selected).current;
  return h(
    'div',
    { ref: el, className: cx('wfx-tabs', className), ...rest },
    h('div', { role: 'tablist', 'aria-label': label }, items.map((t, i) => h('button', { key: i, type: 'button', role: 'tab', 'aria-selected': i === first }, t.label))),
    items.map((t, i) => h('div', { key: i, role: 'tabpanel', hidden: i !== first }, t.content)),
  );
});

export type FrostedModalProps = Omit<Box, 'as'> & ModalOptions & { open?: boolean; onClose?: () => void };

/** A frosted native `<dialog>`. Drive it with `open` / `onClose`, or with a ref. */
export const FrostedModal = forwardRef<ModalHandle | null, FrostedModalProps>(function FrostedModal({ open, onClose, dismiss, frost, className, ...rest }, ref) {
  const [el, hd] = useBehavior<ModalHandle>('modal', { dismiss, frost }, [dismiss, frost]);
  useEvent(el, 'close', onClose);
  useImperativeHandle(ref, () => ({ open: () => hd.current?.open(), close: (v?: string) => hd.current?.close(v), destroy: () => hd.current?.destroy() }), []);
  useEffect(() => {
    if (open !== undefined) open ? hd.current?.open() : hd.current?.close();
  }, [open]);
  return h('dialog', { ref: el, className: cx('wfx-modal', className), ...rest });
});

/** Turns the cursor over its children into a mitten. */
export function MittenCursor({ as = 'div', color, cuff, className, ...rest }: Omit<Box, 'color'> & MittenOptions) {
  const [ref] = useBehavior('mitten', { color, cuff }, [color, cuff]);
  return h(as, { ref, className: cx('wfx-mitten', className), ...rest });
}

export { toast } from '../ui/toast';

/* ------------------------------------------------------------------- sketch */

const sketchDeps = (o: SketchOptions) => [o.shape, o.fill, o.gap, o.roughness, o.radius, o.width, o.redraw, o.seed];

/** A box with a hand-drawn outline and optional shading. It redraws itself on hover. */
export function Sketch({ as = 'div', shape, fill, gap, roughness, radius, width, redraw, seed, className, ...rest }: Box & SketchOptions) {
  const o = { shape, fill, gap, roughness, radius, width, redraw, seed };
  const [ref] = useBehavior('sketch', o, sketchDeps(o));
  return h(as, { ref, className: cx('wfx-sketch', className), ...rest });
}

/** A hand-drawn button. `fill="solid"` makes it the primary one. */
export const SketchButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & SketchOptions>(function SketchButton(
  { shape, fill, gap, roughness, radius, width, redraw, seed, className, type = 'button', ...rest },
  ref,
) {
  const o = { shape, fill, gap, roughness, radius, width, redraw, seed };
  const [el] = useBehavior('sketch', o, sketchDeps(o));
  useImperativeHandle(ref, () => el.current as HTMLButtonElement, []);
  return h('button', { ref: el, type, 'data-fill': fill, className: cx('wfx-sketch-button', fill === 'solid' && 'wfx-sketch-button--solid', className), ...rest });
});

/** A hand-drawn text field. */
export const SketchInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { roughness?: number; seed?: number }>(function SketchInput(
  { roughness, seed, className, ...rest },
  ref,
) {
  const [el] = useBehavior('sketch', { roughness, seed }, [roughness, seed]);
  useImperativeHandle(ref, () => el.current as HTMLInputElement, []);
  return h('input', { ref: el, className: cx('wfx-sketch-input', className), ...rest });
});

/** A hand-drawn checkbox or radio button. Native underneath. */
export const SketchCheck = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { type?: 'checkbox' | 'radio' }>(function SketchCheck(
  { type = 'checkbox', className, ...rest },
  ref,
) {
  useStyles();
  return h('input', { ref, type, className: cx('wfx-check', className), ...rest });
});

/** A native `<progress>` shaded in with a pencil. */
export const SketchProgress = forwardRef<HTMLProgressElement, ProgressHTMLAttributes<HTMLProgressElement>>(function SketchProgress({ className, ...rest }, ref) {
  useStyles();
  return h('progress', { ref, className: cx('wfx-sketch-progress', className), ...rest });
});

/** Underline, circle, box, highlight, strike or bracket a few words with a pen. */
export function Mark({ as = 'span', type = 'underline', animate, seed, className, ...rest }: Box & MarkOptions) {
  const [ref] = useBehavior('mark', { type, animate, seed }, [type, animate, seed]);
  return h(as, { ref, 'data-mark': type, className: cx('wfx-mark', className), ...rest });
}

/** A small winter drawing. Purely decorative unless you give it an `aria-label`. */
export function Doodle({ name, size, roughness, seed, className, style, ...rest }: Omit<Box, 'as' | 'children'> & { name: DoodleName; size?: number | string; roughness?: number; seed?: number }) {
  const [ref] = useBehavior('doodle', { name, roughness, seed }, [name, roughness, seed]);
  const st = (size !== undefined ? { ...style, '--size': typeof size === 'number' ? `${size}px` : size } : style) as CSSProperties;
  return h('span', { ref, className: cx('wfx-doodle', className), style: st, role: rest['aria-label'] ? 'img' : undefined, ...rest, dangerouslySetInnerHTML: { __html: doodleSvg(name, { roughness, seed }) } });
}

export type SnowmanProps = Omit<Box, 'as' | 'children' | 'onChange'> & SnowmanOptions & { size?: number | string; onChange?: (look: SnowmanLook) => void };

/** A snowman to build and dress. Click a part to change it. */
export const Snowman = forwardRef<SnowmanHandle | null, SnowmanProps>(function Snowman(
  { hat, nose, scarf, arms, buttons, build, seed, size, onChange, className, style, ...rest },
  ref,
) {
  const o = { hat, nose, scarf, arms, buttons, build, seed };
  const [el, hd] = useBehavior<SnowmanHandle>('snowman', o, Object.values(o));
  useEvent(el, 'wfx:change', (e) => onChange?.((e as CustomEvent<SnowmanLook>).detail));
  useImperativeHandle(ref, () => ({
    get value() {
      return hd.current!.value;
    },
    set: (l: Partial<SnowmanLook>) => hd.current?.set(l),
    reset: () => hd.current?.reset(),
    shuffle: () => hd.current?.shuffle(),
    svg: () => hd.current?.svg() ?? '',
    destroy: () => hd.current?.destroy(),
  }), []);
  const st = (size !== undefined ? { ...style, '--size': typeof size === 'number' ? `${size}px` : size } : style) as CSSProperties;
  // React never touches the inside again: the markup string only changes with the props.
  const look = Object.fromEntries(Object.entries({ hat, nose, scarf, arms, buttons }).filter(([, v]) => v)) as Partial<SnowmanLook>;
  return h('div', { ref: el, className: cx('wfx-snowman', className), style: st, ...rest, dangerouslySetInnerHTML: { __html: snowmanSvg({ ...look, seed, balls: build ? 0 : 3 }) } });
});
