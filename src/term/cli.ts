import { knit, SWEATER_PALETTES } from '../sims/sweater';
import { Encoder, detectColorMode, type ColorMode } from './ansi';
import { PixelBuffer, rgb } from './buffer';
import { type Key, type Scene, type SceneName, type SceneOptions, SCENES, greeting } from './scenes';

const VERSION = '0.3.0';

const HELP = `
  \x1b[1msnowpile\x1b[0m ❄  cozy winter effects for your terminal

  \x1b[1mUsage\x1b[0m
    npx snowpile [scene] [options]

  \x1b[1mScenes\x1b[0m
    snow        snow that piles up on your text and on the trees (default)
    fire        a crackling pixel fireplace
    fireworks   fireworks over a sleeping city
    lights      string lights swaying over the snow
    countdown   giant snowy countdown to New Year, then fireworks
    sweater     print an ugly-sweater knit pattern with your name

  \x1b[1mOptions\x1b[0m
    --text "Happy 2027"   text for snow / lights (default: a seasonal greeting)
    --no-trees            snow without the pine trees
    --demo                countdown: start 10 seconds before midnight
    --to 2027-01-01T00:00 countdown: custom target
    --name Ada            sweater: knit a name in
    --palette nordic      sweater: classic | nordic | forest | candy | midnight
    --fps 30              frames per second
    --seed 42             reproducible randomness
    --snapshot 6          render 6 simulated seconds, print one frame, exit
    --size 100x30         size for --snapshot when not in a terminal
    --256                 force 256-colour mode

  \x1b[1mKeys\x1b[0m   ←/→ wind · space shake/stoke/launch · f fireworks · q quit
`;

interface Args {
  scene: string;
  flags: Record<string, string | boolean>;
}

export function parseArgs(argv: string[]): Args {
  const flags: Record<string, string | boolean> = {};
  let scene = '';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') && !['no-trees', 'demo', '256', 'help', 'version'].includes(k)) flags[k] = argv[++i];
      else flags[k] = true;
    } else if (a === '-h') flags.help = true;
    else if (a === '-v') flags.version = true;
    else if (!scene) scene = a;
  }
  return { scene: scene || 'snow', flags };
}

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return rgb(c(n >> 16), c((n >> 8) & 255), c(n & 255));
}

/** Render the sweater as rows of knit stitches: each stitch is "\/" in its yarn colour. */
export function sweaterText(cols: number, name: string | undefined, palette: string, seed: number | undefined, mode: ColorMode): string {
  const p = knit({ width: Math.max(20, Math.floor(cols / 2)), text: name, palette: palette as keyof typeof SWEATER_PALETTES, seed });
  const enc = (c: number, bg: boolean) =>
    mode === 'truecolor' ? `${bg ? 48 : 38};2;${(c >> 16) & 255};${(c >> 8) & 255};${c & 255}` : `${bg ? 48 : 38};5;${16 + 36 * Math.round(((c >> 16) & 255) / 51) + 6 * Math.round(((c >> 8) & 255) / 51) + Math.round((c & 255) / 51)}`;
  let out = '';
  for (let y = 0; y < p.h; y++) {
    let line = '';
    for (let x = 0; x < p.w; x++) {
      const hex = p.palette[p.cells[y * p.w + x]];
      line += `\x1b[${enc(shade(hex, 1), false)};${enc(shade(hex, 0.62), true)}m\\/`;
    }
    out += line + '\x1b[0m\n';
  }
  return out;
}

export async function main(argv = process.argv.slice(2)) {
  const { scene: name, flags } = parseArgs(argv);
  const out = process.stdout;
  if (flags.help || name === 'help') return void out.write(HELP);
  if (flags.version) return void out.write(VERSION + '\n');
  const mode: ColorMode = flags['256'] ? '256' : detectColorMode(process.env);
  const seed = flags.seed !== undefined ? Number(flags.seed) : undefined;

  if (name === 'sweater') {
    out.write(sweaterText(out.columns || 80, (flags.name ?? flags.text) as string | undefined, (flags.palette as string) ?? 'classic', seed, mode));
    return;
  }

  const factory = SCENES[name as SceneName];
  if (!factory) {
    out.write(`Unknown scene "${name}".\n${HELP}`);
    process.exitCode = 1;
    return;
  }
  const opts: SceneOptions = {
    text: typeof flags.text === 'string' ? flags.text : name === 'snow' ? greeting() : undefined,
    seed,
    to: typeof flags.to === 'string' ? flags.to : undefined,
    demo: !!flags.demo,
    trees: !flags['no-trees'],
  };

  const size = () => {
    const [sw, sh] = String(flags.size ?? '').split('x').map(Number);
    const cols = out.isTTY && !flags.size ? out.columns : sw || 100;
    const rows = out.isTTY && !flags.size ? out.rows : sh || 30;
    return { cols, rows };
  };
  let { cols, rows } = size();
  // The last row holds the hint line.
  let buf = new PixelBuffer(cols, (rows - 1) * 2);
  const scene: Scene = factory(buf.w, buf.h, opts);
  const enc = new Encoder(mode);
  const fps = Math.max(5, Math.min(60, Number(flags.fps) || 30));

  if (flags.snapshot !== undefined || !out.isTTY) {
    const secs = Number(flags.snapshot) || 6;
    for (let t = 0; t < secs; t += 1 / fps) scene.step(1 / fps);
    scene.draw(buf);
    out.write(enc.frame(buf, true, true) + '\x1b[0m\n');
    return;
  }

  const restore = () => {
    out.write('\x1b[0m\x1b[?25h\x1b[?1049l');
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
  };
  out.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  process.on('exit', restore);
  const quit = () => {
    clearInterval(timer);
    process.exit(0);
  };
  process.on('SIGINT', quit);
  process.on('SIGTERM', quit);

  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (d: string) => {
      if (d === 'q' || d === 'Q' || d === '\x03' || d === '\x1b') return quit();
      const map: Record<string, Key> = { '\x1b[D': 'left', '\x1b[C': 'right', '\x1b[A': 'up', '\x1b[B': 'down', ' ': 'space', f: 'f', F: 'f', '\r': 'enter' };
      const k = map[d];
      if (k) scene.key?.(k);
    });
  }

  out.on('resize', () => {
    ({ cols, rows } = size());
    buf = new PixelBuffer(cols, (rows - 1) * 2);
    scene.resize(buf.w, buf.h);
    enc.reset();
    out.write('\x1b[2J');
  });

  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    scene.step(dt);
    scene.draw(buf);
    const hint = ` ❄ snowpile ${name} · ${scene.hint} `;
    let frame = enc.frame(buf);
    frame += `\x1b[${rows};1H\x1b[0m\x1b[2m${hint.slice(0, cols).padEnd(cols)}\x1b[0m`;
    out.write(frame);
  }, 1000 / fps);
}
