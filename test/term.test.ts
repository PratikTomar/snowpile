import { describe, expect, it } from 'vitest';
import { Encoder, detectColorMode } from '../src/term/ansi';
import { PixelBuffer, rgb } from '../src/term/buffer';
import { SCENES } from '../src/term/scenes';
import { parseArgs, sweaterText } from '../src/term/cli';

describe('terminal encoder', () => {
  it('packs two pixels per cell and only redraws what changed', () => {
    const buf = new PixelBuffer(4, 4);
    buf.fill(rgb(0, 0, 0));
    buf.set(1, 0, rgb(255, 0, 0));
    const enc = new Encoder('truecolor');
    const first = enc.frame(buf);
    expect(first).toContain('▀');
    expect(first).toContain('38;2;255;0;0');
    expect(enc.frame(buf)).toBe('');
    buf.set(3, 3, rgb(0, 0, 255));
    const diff = enc.frame(buf);
    expect(diff).toContain('\x1b[2;4H');
    expect(diff.match(/▀/g)?.length).toBe(1);
  });

  it('prints snapshots as plain lines', () => {
    const buf = new PixelBuffer(3, 4);
    buf.fill(rgb(10, 20, 30));
    const out = new Encoder('256').frame(buf, true, true);
    expect(out.split('\n')).toHaveLength(2);
    expect(out).not.toMatch(/\x1b\[\d+;\d+H/);
  });

  it('detects truecolor terminals', () => {
    expect(detectColorMode({ COLORTERM: 'truecolor' })).toBe('truecolor');
    expect(detectColorMode({ WT_SESSION: '1' })).toBe('truecolor');
    expect(detectColorMode({ TERM: 'xterm' })).toBe('256');
  });
});

describe('scenes', () => {
  it('every scene steps and draws without throwing', () => {
    for (const [name, make] of Object.entries(SCENES)) {
      const buf = new PixelBuffer(80, 40);
      const scene = make(80, 40, { text: 'Hi', seed: 1, demo: true });
      for (let i = 0; i < 90; i++) scene.step(1 / 30);
      scene.draw(buf);
      scene.key?.('space');
      scene.resize(60, 30);
      expect(buf.data.some((c) => c !== 0), name).toBe(true);
    }
  });

  it('snow settles on the text', () => {
    const s = SCENES.snow(80, 40, { text: 'HI', seed: 4, trees: false });
    for (let i = 0; i < 30 * 40; i++) s.step(1 / 30);
    // some snow sits directly on a letter pixel
    let onText = 0;
    for (let i = 80; i < s.grid.length; i++) if (s.grid[i - 80] === 4 && s.grid[i] === 1) onText++;
    expect(onText).toBeGreaterThan(0);
  });
});

describe('cli', () => {
  it('parses scenes and flags', () => {
    expect(parseArgs(['snow', '--text', 'Hello there', '--no-trees', '--fps=20'])).toEqual({
      scene: 'snow',
      flags: { text: 'Hello there', 'no-trees': true, fps: '20' },
    });
  });

  it('knits a sweater with a name', () => {
    const out = sweaterText(80, 'Ada', 'nordic', 1, 'truecolor');
    expect(out.split('\n').length).toBeGreaterThan(20);
    expect(out).toContain('\\/');
  });
});
