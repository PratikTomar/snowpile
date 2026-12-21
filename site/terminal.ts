import { PixelBuffer } from '../src/term/buffer';
import { type Key, type Scene, type SceneName, SCENES } from '../src/term/scenes';

const TABS: { name: SceneName; cmd: string; opts: Record<string, unknown> }[] = [
  { name: 'snow', cmd: 'npx snowpile snow --text "Happy 2027"', opts: { text: 'Happy 2027' } },
  { name: 'fire', cmd: 'npx snowpile fire', opts: {} },
  { name: 'fireworks', cmd: 'npx snowpile fireworks', opts: {} },
  { name: 'countdown', cmd: 'npx snowpile countdown --demo', opts: { demo: true } },
  { name: 'lights', cmd: 'npx snowpile lights', opts: {} },
];

/** Run the real terminal scenes in the page, drawing each half-block pixel as a canvas pixel. */
export function mountTerminal(canvas: HTMLCanvasElement, tabs: HTMLElement, cmd: HTMLElement) {
  const ctx = canvas.getContext('2d')!;
  const cols = 120;
  const rows = 34;
  const buf = new PixelBuffer(cols, rows * 2);
  // Each pixel is drawn 4×4 real pixels, text cells are 4×8.
  const S = 4;
  canvas.width = cols * S;
  canvas.height = rows * 2 * S;
  const img = ctx.createImageData(cols, rows * 2);
  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows * 2;
  const sctx = small.getContext('2d')!;
  let scene: Scene;
  let current = TABS[0];
  let visible = false;

  const select = (t: (typeof TABS)[number]) => {
    current = t;
    scene = SCENES[t.name](buf.w, buf.h, t.opts);
    buf.light.fill(0);
    cmd.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = '$ ';
    cmd.append(b, t.cmd, document.createTextNode(`   ·   ${scene.hint.replace(' · q quit', '')}`));
    tabs.querySelectorAll('button').forEach((el) => el.classList.toggle('active', el.dataset.name === t.name));
  };

  for (const t of TABS) {
    const b = document.createElement('button');
    b.textContent = t.name;
    b.dataset.name = t.name;
    b.addEventListener('click', () => select(t));
    tabs.appendChild(b);
  }
  select(current);

  // Keys work when the terminal has been clicked (focus).
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', (e) => {
    const map: Record<string, Key> = { ArrowLeft: 'left', ArrowRight: 'right', ' ': 'space', f: 'f', Enter: 'enter' };
    const k = map[e.key];
    if (k) {
      e.preventDefault();
      scene.key?.(k);
    }
  });
  canvas.addEventListener('pointerdown', () => scene.key?.('space'));

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  let last = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!visible) return;
    scene.step(dt);
    scene.draw(buf);
    const d = img.data;
    for (let i = 0; i < buf.data.length; i++) {
      const c = buf.data[i];
      d[i * 4] = c >> 16;
      d[i * 4 + 1] = (c >> 8) & 255;
      d[i * 4 + 2] = c & 255;
      d[i * 4 + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    ctx.font = `${S * 2 - 1}px ui-monospace, Consolas, monospace`;
    ctx.textBaseline = 'top';
    for (const l of buf.labels) {
      ctx.fillStyle = `rgb(${l.fg >> 16},${(l.fg >> 8) & 255},${l.fg & 255})`;
      ctx.fillText(l.text, l.col * S, l.row * S * 2);
    }
  };
  requestAnimationFrame(loop);
}
