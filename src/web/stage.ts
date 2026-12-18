/**
 * One shared, click-through canvas over the page and one animation loop for
 * every effect. Created lazily on the first effect and removed with the last.
 */
export interface Effect {
  /** Lower layers draw first. */
  layer: number;
  paused?: boolean;
  update(dt: number, stage: Stage): void;
  draw(ctx: CanvasRenderingContext2D, stage: Stage): void;
  down?(x: number, y: number, ev: PointerEvent): void;
}

export interface Pointer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** False until the pointer has moved over the page (and after it leaves). */
  active: boolean;
  down: boolean;
}

export interface Stage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dpr: number;
  time: number;
  pointer: Pointer;
  /** True when the user asked for reduced motion. */
  reduced: boolean;
  /** 0.3..1, lowered automatically when frames run slow. */
  quality: number;
  add(e: Effect): void;
  remove(e: Effect): void;
}

let stage: (Stage & { effects: Effect[] }) | null = null;
let zIndex = 2147483000;

/** Set the overlay's z-index (call before starting effects, or any time). */
export function setZIndex(z: number) {
  zIndex = z;
  if (stage) stage.canvas.style.zIndex = String(z);
}

export const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

export function getStage(): Stage {
  if (stage) return stage;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.winterfx = '';
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: String(zIndex),
  });
  const ctx = canvas.getContext('2d')!;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const effects: Effect[] = [];
  const pointer: Pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0, active: false, down: false };
  let raf = 0;
  let last = 0;
  let lastMove = 0;
  let slow = 0;

  const s: Stage & { effects: Effect[] } = {
    canvas,
    ctx,
    w: 0,
    h: 0,
    dpr: 1,
    time: 0,
    pointer,
    reduced: !!motion?.matches,
    quality: 1,
    effects,
    add(e) {
      if (effects.includes(e)) return;
      effects.push(e);
      effects.sort((a, b) => a.layer - b.layer);
      if (effects.length === 1) start();
    },
    remove(e) {
      const i = effects.indexOf(e);
      if (i >= 0) effects.splice(i, 1);
      if (!effects.length) stop();
    },
  };

  const resize = () => {
    s.dpr = Math.min(2, window.devicePixelRatio || 1);
    s.w = window.innerWidth;
    s.h = window.innerHeight;
    canvas.width = Math.round(s.w * s.dpr);
    canvas.height = Math.round(s.h * s.dpr);
  };
  const onMove = (e: PointerEvent) => {
    const now = performance.now();
    const dt = Math.max(1, now - lastMove) / 1000;
    lastMove = now;
    if (pointer.active) {
      // Smoothed velocity in px/s.
      pointer.vx += ((e.clientX - pointer.x) / dt - pointer.vx) * 0.5;
      pointer.vy += ((e.clientY - pointer.y) / dt - pointer.vy) * 0.5;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  };
  const onDown = (e: PointerEvent) => {
    onMove(e);
    pointer.down = true;
    for (const fx of effects) if (!fx.paused) fx.down?.(e.clientX, e.clientY, e);
  };
  const onUp = () => (pointer.down = false);
  const onLeave = (e: PointerEvent | MouseEvent) => {
    if (!(e as MouseEvent).relatedTarget) pointer.active = false;
  };
  const onMotion = () => (s.reduced = !!motion?.matches);

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (!dt) return;
    s.time += dt;
    // Adaptive quality: back off when frames take > 22ms for a while.
    if (dt > 0.022) slow = Math.min(3, slow + dt);
    else slow = Math.max(0, slow - dt * 0.5);
    if (slow > 1.5) s.quality = Math.max(0.3, s.quality - dt * 0.2);
    else if (slow === 0) s.quality = Math.min(1, s.quality + dt * 0.05);
    pointer.vx *= Math.exp(-dt * 6);
    pointer.vy *= Math.exp(-dt * 6);
    for (const fx of effects) if (!fx.paused) fx.update(dt, s);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    for (const fx of effects) {
      ctx.save();
      fx.draw(ctx, s);
      ctx.restore();
    }
  };

  function start() {
    resize();
    document.body.appendChild(canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerout', onLeave as EventListener, { passive: true });
    motion?.addEventListener?.('change', onMotion);
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    canvas.remove();
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointerout', onLeave as EventListener);
    motion?.removeEventListener?.('change', onMotion);
    stage = null;
  }

  return (stage = s);
}

/** Common handle returned by every effect. */
export interface Handle {
  pause(): void;
  resume(): void;
  destroy(): void;
  readonly paused: boolean;
}

export function makeHandle<T extends object>(effect: Effect, extra: T, cleanup?: () => void): Handle & NoInfer<T> {
  const st = getStage();
  st.add(effect);
  let dead = false;
  const base: Handle = {
    pause: () => void (effect.paused = true),
    resume: () => void (effect.paused = false),
    destroy: () => {
      if (dead) return;
      dead = true;
      cleanup?.();
      st.remove(effect);
    },
    get paused() {
      return !!effect.paused;
    },
  };
  return Object.assign(base, extra);
}

/** A no-op handle for server rendering, so `snow()` is safe to call anywhere. */
export function noopHandle<T extends object>(extra: T): Handle & NoInfer<T> {
  return Object.assign({ pause() {}, resume() {}, destroy() {}, paused: true }, extra);
}
