import { FIRE_PALETTE, Fire } from '../../sims/fire';
import { type Effect, type Handle, isBrowser, makeHandle, noopHandle } from '../stage';
import { type Target, resolve } from '../surfaces';

export interface FireplaceOptions {
  /** Element to burn inside (fills its bottom). Default: along the bottom of the window. */
  target?: Target;
  /** Flame area height in px. Default 150 (or the element's height). */
  height?: number;
  /** Size of one fire pixel. Default 4. Use 1–2 with `look: 'soft'`. */
  pixel?: number;
  /** `pixel` for crisp pixel art, `soft` for smooth flames. Default `pixel`. */
  look?: 'pixel' | 'soft';
  intensity?: number;
  /** Draw a couple of logs under the flames. Default true when `target` is set. */
  logs?: boolean;
  /** Warm glow light around the fire. Default true. */
  glow?: boolean;
  /** Hovering fans the flames and clicking throws sparks. Default true. */
  interactive?: boolean;
}

export interface FireplaceHandle extends Handle {
  setIntensity(v: number): void;
}

export function fireplace(opts: FireplaceOptions = {}): FireplaceHandle {
  if (!isBrowser()) return noopHandle({ setIntensity() {} });
  const px = opts.pixel ?? 4;
  const el = opts.target ? resolve(opts.target)[0] : null;
  const fire = new Fire(10, 10, { intensity: opts.intensity ?? 1 });
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d')!;
  let img: ImageData | null = null;
  let rect = { x: 0, y: 0, w: 0, h: 0 };
  let acc = 0;
  let t = 0;
  const logs = opts.logs ?? !!el;
  const interactive = opts.interactive !== false;

  const effect: Effect = {
    layer: 3,
    update(dt, st) {
      t += dt;
      if (el) {
        const r = el.getBoundingClientRect();
        const h = Math.min(r.height, opts.height ?? r.height);
        rect = { x: r.left, y: r.bottom - h, w: r.width, h };
      } else {
        const h = opts.height ?? 150;
        rect = { x: 0, y: st.h - h, w: st.w, h };
      }
      fire.resize(rect.w / px, rect.h / px);
      if (buf.width !== fire.w || buf.height !== fire.h) {
        buf.width = fire.w;
        buf.height = fire.h;
        img = bctx.createImageData(fire.w, fire.h);
      }
      const p = st.pointer;
      if (interactive && p.active && p.x > rect.x && p.x < rect.x + rect.w && p.y > rect.y - 120 && p.y < rect.y + rect.h) {
        fire.stoke((p.x - rect.x) / px, 10, dt * 4);
      }
      fire.wind = Math.max(-0.5, Math.min(0.5, p.vx / 3000));
      // The heat grid looks best stepped at ~30 Hz, like the original.
      acc += st.reduced ? dt * 0.4 : dt;
      while (acc > 1 / 30) {
        acc -= 1 / 30;
        fire.step(1 / 30);
      }
    },
    draw(ctx) {
      if (!img || rect.h < 2) return;
      const d = img.data;
      const heat = fire.heat;
      for (let i = 0; i < heat.length; i++) {
        const k = heat[i] * 4;
        d[i * 4] = FIRE_PALETTE[k];
        d[i * 4 + 1] = FIRE_PALETTE[k + 1];
        d[i * 4 + 2] = FIRE_PALETTE[k + 2];
        d[i * 4 + 3] = FIRE_PALETTE[k + 3];
      }
      bctx.putImageData(img, 0, 0);
      const { x, y, w, h } = rect;
      if (opts.glow !== false) {
        const flick = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
        // An ellipse, so wide fires fade out upwards too instead of ending in a line.
        ctx.save();
        ctx.translate(x + w / 2, y + h);
        ctx.scale(Math.max(w * 0.6, h), h * 2.8);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(255,140,40,${0.28 * flick})`);
        g.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.fillStyle = g;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillRect(-1, -1, 2, 1);
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = opts.look === 'soft';
      ctx.drawImage(buf, x, y, w, h);
      if (logs) {
        const lw = Math.min(w * 0.3, 320);
        const lh = Math.max(8, h * 0.12);
        ctx.fillStyle = '#3b2416';
        ctx.save();
        ctx.translate(x + w / 2, y + h - lh * 0.6);
        for (const a of [-0.07, 0.07]) {
          ctx.save();
          ctx.rotate(a);
          ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
          ctx.fillStyle = '#5a3a22';
          ctx.fillRect(-lw / 2, -lh / 2, lw, lh * 0.3);
          ctx.fillStyle = '#c4703a';
          ctx.fillRect(a < 0 ? -lw / 2 : lw / 2 - lh * 0.5, -lh / 2, lh * 0.5, lh);
          ctx.restore();
          ctx.fillStyle = '#3b2416';
        }
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const e of fire.embers) {
        const a = Math.max(0, e.life / e.max);
        ctx.fillStyle = `rgba(255,${(150 + 90 * a) | 0},${(60 * a) | 0},${a})`;
        const s = px * (0.5 + a * 0.6);
        ctx.fillRect(x + e.x * px, y + e.y * px, s, s);
      }
    },
    down(cx, cy) {
      if (interactive && cx > rect.x && cx < rect.x + rect.w && cy > rect.y - 60 && cy < rect.y + rect.h) {
        fire.burst((cx - rect.x) / px, Math.min(fire.h - 2, (cy - rect.y) / px + 4), 30);
        fire.stoke((cx - rect.x) / px, 14, 1);
      }
    },
  };

  return makeHandle(effect, { setIntensity: (v: number) => void (fire.intensity = v) });
}
