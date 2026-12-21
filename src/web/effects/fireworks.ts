import { type BurstPattern, Fireworks } from '../../sims/fireworks';
import { type Effect, type Handle, isBrowser, makeHandle, noopHandle } from '../stage';

export interface FireworksOptions {
  /** Launch on click/tap anywhere that isn't a link or control. Default true. */
  click?: boolean;
  /** Rockets per second launched automatically. Default 0. */
  auto?: number;
  patterns?: BurstPattern[];
  /** Burst size multiplier. Default 1 (scaled to the window). */
  scale?: number;
}

export interface FireworksHandle extends Handle {
  launch(x?: number, y?: number, pattern?: BurstPattern): void;
  /** A grand finale for `seconds` seconds. */
  finale(seconds?: number): void;
  setAuto(perSecond: number): void;
}

const INTERACTIVE = 'a, button, input, textarea, select, label, summary, [contenteditable], [role="button"]';

export function fireworks(opts: FireworksOptions = {}): FireworksHandle {
  if (!isBrowser()) return noopHandle({ launch() {}, finale() {}, setAuto() {} });
  const sim = new Fireworks();
  const colors = new Map<number, string>();
  const css = (c: number) => {
    let s = colors.get(c);
    if (!s) colors.set(c, (s = `rgb(${c >> 16},${(c >> 8) & 255},${c & 255})`));
    return s;
  };
  let auto = opts.auto ?? 0;
  let finaleLeft = 0;
  let acc = 0;
  let w = window.innerWidth;
  let h = window.innerHeight;
  const pattern = () => (opts.patterns?.length ? opts.patterns[(Math.random() * opts.patterns.length) | 0] : undefined);

  const launch = (x = w * (0.15 + Math.random() * 0.7), y = h * (0.15 + Math.random() * 0.3), p = pattern()) => sim.launch(x, h + 10, y, p);

  const effect: Effect = {
    layer: 2,
    update(dt, st) {
      w = st.w;
      h = st.h;
      sim.scale = (opts.scale ?? 1) * Math.max(0.6, Math.min(1.6, Math.min(w, h) / 700));
      sim.gravity = 160 * sim.scale;
      const rate = (finaleLeft > 0 ? 7 : auto) * (st.reduced ? 0.2 : 1);
      finaleLeft -= dt;
      acc += rate * dt;
      while (acc >= 1) {
        acc--;
        launch();
      }
      const up = sim.rockets.length;
      sim.step(dt);
      if (sim.rockets.length < up) document.dispatchEvent(new CustomEvent('snowpile:burst'));
    },
    draw(ctx) {
      ctx.globalCompositeOperation = 'lighter';
      for (const f of sim.flashes) {
        const a = f.life / 0.35;
        const r = 140 * sim.scale;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        g.addColorStop(0, `rgba(${f.color[0]},${f.color[1]},${f.color[2]},${0.35 * a})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      const { x, y, vx, vy, life, max, col } = sim;
      for (let i = 0; i < sim.n; i++) {
        const a = life[i] / max[i];
        ctx.globalAlpha = a < 0.3 ? a / 0.3 * (0.6 + 0.4 * Math.random()) : 1;
        ctx.strokeStyle = css(col[i]);
        ctx.beginPath();
        ctx.moveTo(x[i] - vx[i] * 0.035, y[i] - vy[i] * 0.035);
        ctx.lineTo(x[i], y[i]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff3d6';
      for (const r of sim.rockets) ctx.fillRect(r.x - 1.5, r.y - 1.5, 3, 3);
    },
    down(cx, cy, ev) {
      if (opts.click === false) return;
      const t = ev.target as Element | null;
      if (t?.closest?.(INTERACTIVE)) return;
      sim.launch(cx + (Math.random() - 0.5) * 40, h + 10, cy, pattern());
    },
  };

  return makeHandle(effect, {
    launch,
    finale: (seconds = 6) => void (finaleLeft = seconds),
    setAuto: (v: number) => void (auto = v),
  });
}
