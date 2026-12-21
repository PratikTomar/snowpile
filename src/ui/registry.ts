import { type GiftOptions, gift } from './behaviors/gift';
import { type GlassOptions, glass } from './behaviors/glass';
import { type GlobeOptions, globe } from './behaviors/globe';
import { ice } from './behaviors/ice';
import { type IcyOptions, type SnowcapOptions, icy, snowcap } from './behaviors/decor';
import { type FrozenOptions, frozen } from './behaviors/frozen';
import { type KnitOptions, knit } from './behaviors/knit';
import { type ScratchOptions, scratch } from './behaviors/scratch';
import { slider } from './behaviors/slider';
import { type MittenOptions, mitten } from './behaviors/mitten';
import { type ModalOptions, modal } from './behaviors/modal';
import { type MarkOptions, type SketchOptions, doodle, mark, sketch } from './behaviors/sketch';
import { type SnowmanOptions, snowman } from './behaviors/snowman';
import { type TabsOptions, tabs } from './behaviors/tabs';
import type { Behavior } from './behaviors/util';

/** Every behaviour by name, with the selector `enhance()` attaches it to. */
export const BEHAVIORS = {
  glass: { sel: '.wfx-glass[data-frost-edge],.wfx-glass[data-wipe]', fn: glass as (el: HTMLElement, o?: GlassOptions) => Behavior },
  knit: { sel: '.wfx-knit', fn: knit as (el: HTMLElement, o?: KnitOptions) => Behavior },
  ice: { sel: '.wfx-ice', fn: ice as (el: HTMLElement) => Behavior },
  frozen: { sel: '.wfx-frozen', fn: frozen as (el: HTMLElement, o?: FrozenOptions) => Behavior },
  slider: { sel: '.wfx-slider', fn: slider as (el: HTMLElement) => Behavior },
  icy: { sel: '.wfx-icy', fn: icy as (el: HTMLElement, o?: IcyOptions) => Behavior },
  snowcap: { sel: '.wfx-snowcap', fn: snowcap as (el: HTMLElement, o?: SnowcapOptions) => Behavior },
  scratch: { sel: '.wfx-scratch', fn: scratch as (el: HTMLElement, o?: ScratchOptions) => Behavior },
  gift: { sel: '.wfx-gift', fn: gift as (el: HTMLElement, o?: GiftOptions) => Behavior },
  globe: { sel: '.wfx-globe', fn: globe as (el: HTMLElement, o?: GlobeOptions) => Behavior },
  tabs: { sel: '.wfx-tabs', fn: tabs as (el: HTMLElement, o?: TabsOptions) => Behavior },
  modal: { sel: 'dialog.wfx-modal', fn: modal as (el: HTMLElement, o?: ModalOptions) => Behavior },
  mitten: { sel: '.wfx-mitten', fn: mitten as (el: HTMLElement, o?: MittenOptions) => Behavior },
  sketch: { sel: '.wfx-sketch,.wfx-sketch-button,.wfx-sketch-input', fn: sketch as (el: HTMLElement, o?: SketchOptions) => Behavior },
  mark: { sel: '.wfx-mark', fn: mark as (el: HTMLElement, o?: MarkOptions) => Behavior },
  doodle: { sel: '.wfx-doodle', fn: doodle as (el: HTMLElement, o?: object) => Behavior },
  snowman: { sel: '.wfx-snowman', fn: snowman as (el: HTMLElement, o?: SnowmanOptions) => Behavior },
} as const;

export type BehaviorName = keyof typeof BEHAVIORS;

/** Start behaviour `name` on `el` with loosely typed options (attributes, dataset). */
export const run = (name: BehaviorName, el: HTMLElement, o?: object): Behavior =>
  (BEHAVIORS[name].fn as (el: HTMLElement, o?: object) => Behavior)(el, o);

const live = new WeakMap<Element, Map<string, Behavior>>();

/**
 * Attach a behaviour once per element. The custom elements, React wrappers and
 * `enhance()` all go through here, so mixing them never double-attaches.
 */
export function use<H extends Behavior>(el: Element, name: string, make: () => H): H {
  let m = live.get(el);
  if (!m) live.set(el, (m = new Map()));
  const have = m.get(name);
  if (have) return have as H;
  const h = make();
  m.set(name, h);
  return h;
}

export function release(el: Element, name?: string) {
  const m = live.get(el);
  if (!m) return;
  for (const [k, h] of m) {
    if (name && k !== name) continue;
    h.destroy();
    m.delete(k);
  }
}

export const attached = (el: Element, name: string) => live.get(el)?.get(name);
