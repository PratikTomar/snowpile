import {
  type CSSProperties,
  type ForwardedRef,
  type ReactNode,
  createElement,
  forwardRef,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  type AuroraOptions,
  type FireplaceOptions,
  type FireworksHandle,
  type FireworksOptions,
  type FrostOptions,
  type IciclesOptions,
  type LightsOptions,
  type Remaining,
  type SnowHandle,
  type SnowOptions,
  type SoundHandle,
  type SoundOptions,
  type SweaterRenderOptions,
  aurora,
  countdown,
  fireplace,
  fireworks,
  formatRemaining,
  frost,
  icicles,
  lights,
  nextNewYear,
  snow,
  sound,
  sweater,
  timeUntil,
} from '../index';

/** Re-run an effect only when its serialisable options change. */
function key(o: object): string {
  return JSON.stringify(o, (_k, v) => (typeof v === 'function' || (typeof Element !== 'undefined' && v instanceof Element) ? undefined : v));
}

function useFx<H extends { destroy(): void }>(start: () => H | null, deps: unknown[], handleRef?: { current: H | null }, outer?: ForwardedRef<H | null>) {
  // The effect starts after refs are attached, so hand the live handle over ourselves.
  const give = (h: H | null) => {
    if (typeof outer === 'function') outer(h);
    else if (outer) outer.current = h;
  };
  useEffect(() => {
    const h = start();
    if (handleRef) handleRef.current = h;
    give(h);
    return () => {
      h?.destroy();
      if (handleRef) handleRef.current = null;
      give(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export type SnowProps = SnowOptions & { paused?: boolean };

/** Snow over the whole page. `accumulate` picks what it piles up on. */
export const Snow = forwardRef<SnowHandle | null, SnowProps>(function Snow({ paused, ...opts }, ref) {
  const h = useRef<SnowHandle | null>(null);
  useFx(() => snow(opts), [key(opts)], h, ref);
  useEffect(() => void (paused ? h.current?.pause() : h.current?.resume()), [paused]);
  return null;
});

interface WrapProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Element type of the wrapper. Default `div`. */
  as?: string;
}

/** Wrap anything to hang icicles under it. */
export function Icicles({ children, className, style, as = 'div', ...opts }: WrapProps & Omit<IciclesOptions, 'target'>) {
  const el = useRef<HTMLElement>(null);
  useFx(() => (el.current ? icicles({ ...opts, target: el.current }) : null), [key(opts)]);
  return createElement(as, { ref: el, className, style }, children);
}

/** Wrap anything to string lights along its edge. Without children, lights hang across the top of the window. */
export function Lights({ children, className, style, as = 'div', ...opts }: WrapProps & Omit<LightsOptions, 'target'>) {
  const el = useRef<HTMLElement>(null);
  const wrap = children !== undefined;
  useFx(() => lights(wrap ? { ...opts, target: el.current } : opts), [key(opts), wrap]);
  return wrap ? createElement(as, { ref: el, className, style }, children) : null;
}

/** A pixel fireplace. Wrap an element to burn inside it, or leave empty for the bottom of the window. */
export function Fireplace({ children, className, style, as = 'div', ...opts }: WrapProps & Omit<FireplaceOptions, 'target'>) {
  const el = useRef<HTMLElement>(null);
  const wrap = children !== undefined;
  useFx(() => fireplace(wrap ? { ...opts, target: el.current } : opts), [key(opts), wrap]);
  return wrap ? createElement(as, { ref: el, className, style: { position: 'relative', ...(style ?? {}) } }, children) : null;
}

/** Frost creeping in from the window edges. */
export function Frost(opts: FrostOptions) {
  useFx(() => frost(opts), [key(opts)]);
  return null;
}

/** Northern lights. Wrap a dark element to fill it, or leave empty for the top of the window. */
export function Aurora({ children, className, style, as = 'div', ...opts }: WrapProps & Omit<AuroraOptions, 'target'>) {
  const el = useRef<HTMLElement>(null);
  const wrap = children !== undefined;
  useFx(() => aurora(wrap ? { ...opts, target: el.current } : opts), [key(opts), wrap]);
  return wrap ? createElement(as, { ref: el, className, style }, children) : null;
}

/** Optional sound. Render it only once the visitor has asked for it. */
export const Sound = forwardRef<SoundHandle | null, SoundOptions>(function Sound(opts, ref) {
  const h = useRef<SoundHandle | null>(null);
  useFx(() => sound(opts), [key(opts)], h, ref);
  return null;
});

/** Fireworks. Use a ref to `launch()` or `finale()`. */
export const Fireworks = forwardRef<FireworksHandle | null, FireworksOptions>(function Fireworks(opts, ref) {
  const h = useRef<FireworksHandle | null>(null);
  useFx(() => fireworks(opts), [key(opts)], h, ref);
  return null;
});

export interface CountdownProps {
  to?: Date | string | number;
  /** Render prop. Default: `12d 04:05:06`. */
  children?: (r: Remaining) => ReactNode;
  message?: ReactNode;
  /** Fireworks finale at zero. Default true. */
  fireworks?: boolean;
  onZero?: () => void;
  className?: string;
}

/** Countdown to New Year (or `to`). Renders a <span> and ends in fireworks. */
export function Countdown({ to, children, message, fireworks: fx = true, onZero, className }: CountdownProps) {
  const target = useRef(to !== undefined ? new Date(to) : nextNewYear());
  const [r, setR] = useState<Remaining | null>(null);
  const zero = useRef(onZero);
  zero.current = onZero;
  useFx(
    () => {
      target.current = to !== undefined ? new Date(to) : nextNewYear();
      return countdown({ to: target.current, onTick: setR, onZero: () => zero.current?.(), fireworks: fx });
    },
    [String(to), fx],
  );
  // Render nothing time-dependent on the server to avoid hydration mismatches.
  if (!r) return createElement('span', { className, suppressHydrationWarning: true });
  const body = r.total <= 0 ? (message ?? `Happy ${target.current.getFullYear()}!`) : children ? children(r) : formatRemaining(r);
  return createElement('span', { className }, body);
}

/** Apply a knitted sweater background to the wrapper. */
export function Sweater({ children, className, style, as = 'div', ...opts }: WrapProps & SweaterRenderOptions) {
  const el = useRef<HTMLElement>(null);
  useEffect(() => (el.current ? sweater(el.current, opts) : undefined), [key(opts)]);
  return createElement(as, { ref: el, className, style }, children);
}

export { timeUntil, nextNewYear };
export type { SoundHandle, SnowHandle, FireworksHandle, Remaining };

export * from './ui';
