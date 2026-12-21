import { type SnowHandle, type SnowOptions, snow } from './web/effects/snow';
import { type IciclesHandle, type IciclesOptions, icicles } from './web/effects/icicles';
import { type LightsHandle, type LightsOptions, lights } from './web/effects/lights';
import { type FireplaceHandle, type FireplaceOptions, fireplace } from './web/effects/fire';
import { type FireworksHandle, type FireworksOptions, fireworks } from './web/effects/fireworks';
import { type FrostHandle, type FrostOptions, frost } from './web/effects/frost';
import { type AuroraOptions, aurora } from './web/effects/aurora';
import type { Handle } from './web/stage';

export { snow, drawPile, type SnowOptions, type SnowHandle } from './web/effects/snow';
export { icicles, type IciclesOptions, type IciclesHandle } from './web/effects/icicles';
export { lights, type LightsOptions, type LightsHandle } from './web/effects/lights';
export { fireplace, type FireplaceOptions, type FireplaceHandle } from './web/effects/fire';
export { fireworks, type FireworksOptions, type FireworksHandle } from './web/effects/fireworks';
export { frost, type FrostOptions, type FrostHandle } from './web/effects/frost';
export { aurora, type AuroraOptions } from './web/effects/aurora';
export { sound, type SoundOptions, type SoundHandle, type SoundName } from './web/sound';
export { countdown, type CountdownOptions, type CountdownHandle } from './web/effects/countdown';
export { sweater, sweaterCanvas, drawKnit, type SweaterRenderOptions, type SweaterHandle } from './web/effects/sweater';
export { setZIndex, type Handle, type Stage, type Effect } from './web/stage';
export type { Target, Fit } from './web/surfaces';
export { nextNewYear, timeUntil, formatRemaining, type Remaining } from './sims/countdown';
export { knit, inkFor, textIndex, SWEATER_PALETTES, MOTIF_NAMES, type SweaterOptions, type SweaterPattern } from './sims/sweater';
export { contrast, luminance } from './core/math';
export type { BurstPattern } from './sims/fireworks';

export interface WinterOptions {
  snow?: boolean | SnowOptions;
  icicles?: boolean | IciclesOptions;
  lights?: boolean | LightsOptions;
  fire?: boolean | FireplaceOptions;
  fireworks?: boolean | FireworksOptions;
  frost?: boolean | FrostOptions;
  aurora?: boolean | AuroraOptions;
}

export interface WinterHandle {
  snow?: SnowHandle;
  icicles?: IciclesHandle;
  lights?: LightsHandle;
  fire?: FireplaceHandle;
  fireworks?: FireworksHandle;
  frost?: FrostHandle;
  aurora?: Handle;
  pause(): void;
  resume(): void;
  destroy(): void;
}

const on = <T extends object>(v: boolean | T | undefined): T | undefined => (v === true ? ({} as T) : v || undefined);

/** Start several effects at once: `winter({ snow: true, lights: true })`. */
export function winter(opts: WinterOptions = { snow: true }): WinterHandle {
  const h: WinterHandle = {
    pause: () => each((x) => x.pause()),
    resume: () => each((x) => x.resume()),
    destroy: () => each((x) => x.destroy()),
  };
  const o = {
    snow: on(opts.snow),
    icicles: on(opts.icicles),
    lights: on(opts.lights),
    fire: on(opts.fire),
    fireworks: on(opts.fireworks),
    frost: on(opts.frost),
    aurora: on(opts.aurora),
  };
  if (o.aurora) h.aurora = aurora(o.aurora);
  if (o.fire) h.fire = fireplace(o.fire);
  if (o.fireworks) h.fireworks = fireworks(o.fireworks);
  if (o.icicles) h.icicles = icicles(o.icicles);
  if (o.snow) h.snow = snow(o.snow);
  if (o.lights) h.lights = lights(o.lights);
  if (o.frost) h.frost = frost(o.frost);
  function each(fn: (x: { pause(): void; resume(): void; destroy(): void }) => void) {
    for (const k of ['snow', 'icicles', 'lights', 'fire', 'fireworks', 'frost', 'aurora'] as const) {
      const x = h[k];
      if (x) fn(x);
    }
  }
  return h;
}
