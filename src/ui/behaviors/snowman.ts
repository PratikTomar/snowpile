import { DEFAULT_LOOK, SNOWMAN_PARTS, type SnowmanLook, type SnowmanPart, safeLook, snowmanSvg } from '../snowman';
import { type Behavior, emit, opt } from './util';

export interface SnowmanOptions extends Partial<SnowmanLook> {
  /** Start with an empty patch of snow and stack the balls by clicking. Default false. */
  build?: boolean;
  seed?: number;
}

export interface SnowmanHandle extends Behavior {
  /** The current look. */
  readonly value: SnowmanLook;
  set(look: Partial<SnowmanLook>): void;
  /** Knock it down and start again from the first snowball. */
  reset(): void;
  /** Pick a random look. */
  shuffle(): void;
  /** The drawing as a standalone SVG string. */
  svg(): string;
}

const PARTS = Object.keys(SNOWMAN_PARTS) as SnowmanPart[];
const STEPS = ['Roll the first snowball', 'Add the middle', 'Add the head'];

/** Build and dress a snowman. Click a part to change it. Fires `wfx:change` with the look. */
export function snowman(el: HTMLElement, o: SnowmanOptions = {}): SnowmanHandle {
  const look = safeLook(Object.fromEntries(PARTS.map((p) => [p, opt<string>(el, p, o[p], DEFAULT_LOOK[p])])));
  const seed = opt(el, 'seed', o.seed, 3);
  let balls = opt(el, 'build', o.build, false) ? 0 : 3;
  const had = el.innerHTML;

  const draw = (pop?: string) => {
    const at = document.activeElement?.closest?.('[data-part],.wfx-snowman__next');
    const focus = at && el.contains(at) ? ((at as HTMLElement).dataset.part ?? 'next') : '';
    el.innerHTML = snowmanSvg({ ...look, seed, balls, interactive: true }) + (balls < 3 ? `<button type="button" class="wfx-snowman__next">${STEPS[balls]}</button>` : '');
    if (pop) el.querySelector(pop)?.classList.add('is-new');
    if (focus) el.querySelector<HTMLElement>(focus === 'next' && balls < 3 ? '.wfx-snowman__next' : `[data-part="${focus === 'next' ? 'hat' : focus}"]`)?.focus({ preventScroll: true });
  };
  const changed = () => emit(el, 'wfx:change', { ...look });

  const act = (t: Element) => {
    if (balls < 3) {
      balls++;
      draw(`[data-ball="${balls}"]`);
      if (balls === 3) changed();
      return;
    }
    const p = t.closest<SVGElement>('[data-part]')?.dataset.part as SnowmanPart | undefined;
    if (!p) return;
    const all = SNOWMAN_PARTS[p] as readonly string[];
    (look as Record<string, string>)[p] = all[(all.indexOf(look[p]) + 1) % all.length];
    draw(`[data-part="${p}"]`);
    changed();
  };
  const onClick = (e: Event) => act(e.target as Element);
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as Element;
    if ((e.key !== 'Enter' && e.key !== ' ') || !t.matches('[data-part]')) return;
    e.preventDefault();
    act(t);
  };
  el.addEventListener('click', onClick);
  el.addEventListener('keydown', onKey);
  draw();

  return {
    get value() {
      return { ...look };
    },
    set(next) {
      Object.assign(look, safeLook(next, look));
      draw();
    },
    reset() {
      balls = 0;
      draw();
    },
    shuffle() {
      for (const p of PARTS) (look as Record<string, string>)[p] = SNOWMAN_PARTS[p][(Math.random() * SNOWMAN_PARTS[p].length) | 0];
      balls = 3;
      draw();
      changed();
    },
    svg: () => snowmanSvg({ ...look, seed }).replace('<svg ', '<svg color="#1d2a33" '),
    destroy() {
      el.removeEventListener('click', onClick);
      el.removeEventListener('keydown', onKey);
      el.innerHTML = had;
    },
  };
}
