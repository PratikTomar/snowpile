import { createRng, range } from '../../core/rng';
import { reducedMotion, tick } from '../ticker';
import { type Behavior, emit, fit, opt, part } from './util';

export interface GiftOptions {
  /** Wrapping paper colour. */
  paper?: string;
  ribbon?: string;
  /** Accessible name of the closed box. Default "Open gift". */
  label?: string;
  confetti?: boolean;
}

export interface GiftHandle extends Behavior {
  open(): void;
  /** Wrap it up again. */
  close(): void;
  readonly opened: boolean;
}

/**
 * Wraps the element's content in a gift box. Clicking (or pressing) the box
 * unties the bow, pops the lid, drops the sides, bursts confetti and reveals
 * the content. Fires `wfx:open`. Without JS the content simply shows.
 */
export function gift(el: HTMLElement, o: GiftOptions = {}): GiftHandle {
  const paper = opt(el, 'paper', o.paper, '');
  const ribbon = opt(el, 'ribbon', o.ribbon, '');
  if (paper) el.style.setProperty('--wfx-paper', paper);
  if (ribbon) el.style.setProperty('--wfx-ribbon', ribbon);

  // Content: reuse a rendered wrapper (React) or move the children into one.
  let content = el.querySelector<HTMLElement>(':scope > .wfx-gift__content');
  const wrapped = !content;
  if (!content) {
    content = document.createElement('div');
    content.className = 'wfx-gift__content';
    while (el.firstChild) content.appendChild(el.firstChild);
    el.appendChild(content);
  }
  const { el: box, made: madeBox } = part(el, 'wfx-gift__box', 'button');
  box.removeAttribute('aria-hidden');
  if (madeBox) {
    box.type = 'button';
    box.innerHTML = '<span class="wfx-gift__base"></span><span class="wfx-gift__lid"><span class="wfx-gift__bow"></span></span>';
  }
  box.setAttribute('aria-label', opt(el, 'label', o.label, 'Open gift'));
  const { el: canvas, made: madeCanvas } = part(el, 'wfx-gift__confetti', 'canvas');
  const confetti = opt(el, 'confetti', o.confetti, true);
  let opened = false;
  let timer = 0;

  const close = () => {
    opened = false;
    clearTimeout(timer);
    el.classList.add('is-wrapped');
    el.classList.remove('is-open');
    box.hidden = false;
    box.setAttribute('aria-expanded', 'false');
    content!.inert = true;
    content!.setAttribute('aria-hidden', 'true');
  };

  // --- confetti -------------------------------------------------------------
  const P = 90;
  const px = new Float32Array(P);
  const py = new Float32Array(P);
  const vx = new Float32Array(P);
  const vy = new Float32Array(P);
  const rot = new Float32Array(P);
  const life = new Float32Array(P);
  const col: string[] = [];
  let ctx: CanvasRenderingContext2D | null = null;
  let cw = 0;
  let chh = 0;
  const burst = () => {
    cw = el.clientWidth;
    chh = el.clientHeight;
    ctx = fit(canvas, cw, chh);
    const rng = createRng();
    const css = getComputedStyle(el);
    const colors = [css.getPropertyValue('--wfx-paper').trim() || '#c8283a', css.getPropertyValue('--wfx-ribbon').trim() || '#e8b64c', '#ffffff', '#2e6b4a', '#4f8fd6'];
    for (let i = 0; i < P; i++) {
      const a = range(rng, -Math.PI * 0.95, -Math.PI * 0.05);
      const s = range(rng, 220, 520);
      px[i] = cw / 2 + range(rng, -30, 30);
      py[i] = chh / 2;
      vx[i] = Math.cos(a) * s;
      vy[i] = Math.sin(a) * s;
      rot[i] = rng() * 6.28;
      life[i] = range(rng, 1.4, 2.4);
      col[i] = colors[i % colors.length];
    }
    t.wake();
  };
  const t = tick((dt) => {
    if (!ctx) return false;
    ctx.clearRect(0, 0, cw, chh);
    let alive = 0;
    for (let i = 0; i < P; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      vx[i] *= Math.exp(-dt * 1.8);
      vy[i] = vy[i] * Math.exp(-dt * 1.8) + 700 * dt;
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      rot[i] += dt * 8;
      if (life[i] <= 0) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = Math.min(1, life[i] * 2);
      ctx.translate(px[i], py[i]);
      ctx.rotate(rot[i]);
      ctx.fillStyle = col[i];
      ctx.fillRect(-4, -2.5 * Math.abs(Math.cos(rot[i] * 1.7)), 8, 5 * Math.abs(Math.cos(rot[i] * 1.7)) + 0.5);
      ctx.restore();
    }
    return alive > 0;
  });

  const open = () => {
    if (opened) return;
    opened = true;
    const hadFocus = document.activeElement === box;
    el.classList.add('is-open');
    box.setAttribute('aria-expanded', 'true');
    content!.inert = false;
    content!.removeAttribute('aria-hidden');
    const reduced = reducedMotion();
    if (confetti && !reduced) window.setTimeout(burst, 380);
    timer = window.setTimeout(() => {
      box.hidden = true;
      el.classList.remove('is-wrapped');
      if (hadFocus) {
        content!.tabIndex = -1;
        content!.focus({ preventScroll: true });
      }
    }, reduced ? 300 : 1300);
    emit(el, 'wfx:open');
  };
  box.addEventListener('click', open);
  close();

  return {
    open,
    close,
    get opened() {
      return opened;
    },
    destroy() {
      clearTimeout(timer);
      t.stop();
      box.removeEventListener('click', open);
      el.classList.remove('is-wrapped', 'is-open');
      content!.inert = false;
      content!.removeAttribute('aria-hidden');
      if (madeBox) box.remove();
      else box.hidden = false;
      if (madeCanvas) canvas.remove();
      if (wrapped) {
        while (content!.firstChild) el.insertBefore(content!.firstChild, content!);
        content!.remove();
      }
    },
  };
}
