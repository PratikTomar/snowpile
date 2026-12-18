import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { rasterize, fitText } from '../src/core/font';
import { Pile } from '../src/sims/pile';
import { Flakes } from '../src/sims/flakes';
import { Fireworks } from '../src/sims/fireworks';
import { Fire } from '../src/sims/fire';
import { Frost } from '../src/sims/frost';
import { Icicles } from '../src/sims/icicles';
import { Rope } from '../src/sims/rope';
import { knit, inkFor, textIndex, SWEATER_PALETTES } from '../src/sims/sweater';
import { contrast } from '../src/core/math';
import { nextNewYear, timeUntil, formatRemaining } from '../src/sims/countdown';

describe('Pile', () => {
  it('conserves mass while relaxing (snow only leaves by spilling)', () => {
    const p = new Pile(200, { maxDepth: 1000 });
    for (let i = 0; i < 300; i++) p.deposit(100, 3);
    const before = p.mass();
    for (let i = 0; i < 500; i++) p.relax(2);
    const [l, r] = p.takeSpill();
    expect(p.mass() + l + r).toBeCloseTo(before, 3);
  });

  it('settles to slopes within the angle of repose', () => {
    const p = new Pile(300, { repose: 1.2, maxDepth: 1000 });
    for (let i = 0; i < 400; i++) p.deposit(150, 4);
    for (let i = 0; i < 4000; i++) p.relax(2);
    expect(p.maxSlope()).toBeLessThanOrEqual(1.2 + 1e-3);
  });

  it('melts snow under the cursor and only there', () => {
    const p = new Pile(200);
    for (let x = 1; x < 200; x += 2) p.deposit(x, 4);
    const far = p.heightAt(10);
    const removed = p.melt(150, 20, 5);
    expect(removed).toBeGreaterThan(0);
    expect(p.heightAt(150)).toBeLessThan(far);
    expect(p.heightAt(10)).toBe(far);
  });

  it('ignores deposits outside the surface and respects maxDepth', () => {
    const p = new Pile(100, { maxDepth: 5 });
    expect(p.deposit(-5, 10)).toBe(false);
    expect(p.deposit(150, 10)).toBe(false);
    for (let i = 0; i < 50; i++) p.deposit(50, 10);
    expect(p.heightAt(50)).toBeLessThanOrEqual(5);
  });

  it('shake empties the pile and reports where the snow was', () => {
    const p = new Pile(100);
    p.deposit(50, 6);
    const chunks = p.shake();
    expect(chunks.length).toBeGreaterThan(0);
    expect(p.mass()).toBe(0);
  });

  it('keeps its snow when the surface resizes', () => {
    const p = new Pile(100);
    for (let x = 1; x < 100; x += 2) p.deposit(x, 2);
    const avg = p.mass() / p.cols;
    p.resize(200);
    expect(p.mass() / p.cols).toBeCloseTo(avg, 1);
  });
});

describe('Flakes', () => {
  it('falls, lands through the callback and recycles', () => {
    const f = new Flakes({ capacity: 10, rng: createRng(1) });
    for (let i = 0; i < 10; i++) f.spawn(i * 10, 0, 1);
    expect(f.spawn(0, 0)).toBe(-1);
    let landed = 0;
    for (let s = 0; s < 120; s++) f.step(1 / 60, 100, 1000, 0, (i) => f.y[i] > 30 && ++landed > 0);
    expect(landed).toBe(10);
    expect(f.n).toBe(0);
  });
});

describe('Fireworks', () => {
  it('rockets burst and every spark eventually dies', () => {
    const fw = new Fireworks({ rng: createRng(7) });
    fw.launch(100, 500, 100, 'peony');
    fw.launch(200, 500, 100, 'crossette');
    let peak = 0;
    for (let s = 0; s < 60 * 8; s++) {
      fw.step(1 / 60);
      peak = Math.max(peak, fw.n);
    }
    expect(peak).toBeGreaterThan(100);
    expect(fw.active).toBe(false);
  });
});

describe('Fire', () => {
  it('produces heat near the bottom and cools upward', () => {
    const fire = new Fire(40, 30, { rng: createRng(3) });
    for (let s = 0; s < 120; s++) fire.step(1 / 30);
    const rowHeat = (y: number) => {
      let t = 0;
      for (let x = 0; x < 40; x++) t += fire.heat[y * 40 + x];
      return t;
    };
    expect(rowHeat(28)).toBeGreaterThan(rowHeat(5));
    expect(rowHeat(28)).toBeGreaterThan(0);
  });
});

describe('Frost', () => {
  it('grows segments from the edges and stays in its band', () => {
    const fr = new Frost(400, 300, { rng: createRng(2), reach: 0.2 });
    let segs = 0;
    for (let s = 0; s < 600; s++) {
      for (const [, , x2, y2] of fr.step(1 / 60)) {
        segs++;
        const d = Math.min(x2, y2, 400 - x2, 300 - y2);
        expect(d).toBeLessThanOrEqual(0.2 * 300 + 1);
      }
    }
    expect(segs).toBeGreaterThan(100);
  });
});

describe('Icicles', () => {
  it('grow, snap when hit, and shatter on the floor', () => {
    const ic = new Icicles(300, { rng: createRng(5), growTime: 2 });
    for (let s = 0; s < 60 * 10; s++) ic.step(1 / 60, 0, 100, 400);
    expect(ic.list.some((i) => i.len > 5)).toBe(true);
    expect(ic.snap(150, 0, 100, 300)).toBeGreaterThan(0);
    let sawShards = false;
    for (let s = 0; s < 60 * 2; s++) {
      ic.step(1 / 60, 0, 100, 400);
      if (ic.shards.length) sawShards = true;
    }
    expect(sawShards).toBe(true);
  });
});

describe('Rope', () => {
  it('sags under gravity between pins', () => {
    const r = Rope.hang(0, 400, 0, 200, 0.1, 10);
    for (let s = 0; s < 300; s++) r.step(1 / 60);
    expect(r.y[5]).toBeGreaterThan(10);
    expect(r.y[0]).toBe(0);
    expect(r.y[10]).toBe(0);
  });
});

describe('sweater', () => {
  it('is deterministic per seed and knits text', () => {
    const a = knit({ seed: 42, text: 'Ada' });
    const b = knit({ seed: 42, text: 'Ada' });
    expect(Buffer.from(a.cells).equals(Buffer.from(b.cells))).toBe(true);
    expect(a.cells.includes(3)).toBe(true); // text colour present
    expect(a.w).toBeGreaterThanOrEqual(rasterize('ADA').w);
  });
});

describe('font', () => {
  it('fits text by wrapping and scaling down', () => {
    const big = fitText('Happy New Year', 200, 100, 3);
    expect(big.w).toBeLessThanOrEqual(200);
    const tight = fitText('Happy New Year', 40, 100, 3);
    expect(tight.w).toBeLessThanOrEqual(40);
  });
});

describe('countdown', () => {
  it('targets local midnight on 1 January', () => {
    const t = nextNewYear(new Date(2026, 11, 31, 23, 59, 50));
    expect(t.getFullYear()).toBe(2027);
    expect(timeUntil(t, new Date(2026, 11, 31, 23, 59, 50)).seconds).toBe(10);
  });

  it('rolls to the following year once past midnight', () => {
    expect(nextNewYear(new Date(2027, 0, 1, 0, 0, 5)).getFullYear()).toBe(2028);
  });

  it('formats days and clamps at zero', () => {
    expect(formatRemaining(timeUntil(Date.UTC(2026, 0, 3), Date.UTC(2026, 0, 1, 1, 2, 3)))).toBe('1d 22:57:57');
    expect(timeUntil(0, 1000).total).toBe(0);
  });
});

describe('sweater text contrast', () => {
  it('knitted text reads on every palette', () => {
    for (const [name, p] of Object.entries(SWEATER_PALETTES)) {
      const i = textIndex(p);
      expect(contrast(p[i], p[0]), name).toBeGreaterThanOrEqual(3);
      const k = knit({ palette: name, text: 'HI' });
      expect(k.cells.includes(i), name).toBe(true);
    }
  });
  it('candy does not use white text on cream', () => {
    expect(textIndex(SWEATER_PALETTES.candy)).not.toBe(3);
  });
  it('inkFor picks a readable overlay colour', () => {
    for (const [name, p] of Object.entries(SWEATER_PALETTES)) expect(contrast(inkFor(name), p[0]), name).toBeGreaterThanOrEqual(4.5);
    expect(inkFor('candy')).not.toBe('#ffffff');
  });
});
