import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { type Point, hachure, roughEllipse, roughLine, roughRect, sketchpad } from '../src/core/rough';
import { Aurora } from '../src/sims/aurora';
import { aurora, sound, winter } from '../src/index';

const pairs = (d: string) => {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return Array.from({ length: n.length / 2 }, (_, i): Point => [n[i * 2], n[i * 2 + 1]]);
};

describe('sketch engine', () => {
  it('escapes colours in the markup', () => {
    const evil = '"><img src=x onerror=alert(1)>';
    const out = sketchpad().rect(0, 0, 9, 9, { paper: evil, tint: evil, ink: evil, fill: 'hachure' }).toString();
    expect(out).not.toContain('<img');
    expect(sketchpad().rect(0, 0, 9, 9, { paper: 'rgb(1 2 3 / .5)' }).toString()).toContain('fill="rgb(1 2 3 / .5)"');
  });

  it('is seeded', () => {
    const draw = (seed: number) => sketchpad({ seed }).rect(0, 0, 80, 40, { fill: 'cross' }).circle(40, 20, 10).svg(80, 40);
    expect(draw(3)).toBe(draw(3));
    expect(draw(3)).not.toBe(draw(4));
  });

  it('lines start and end near where they should, and exactly there with no roughness', () => {
    for (let seed = 0; seed < 30; seed++) {
      const p = pairs(roughLine(createRng(seed), 10, 10, 210, 60, { passes: 1 }));
      expect(Math.hypot(p[0][0] - 10, p[0][1] - 10)).toBeLessThan(3);
      expect(Math.hypot(p[3][0] - 210, p[3][1] - 60)).toBeLessThan(3);
    }
    const flat = pairs(roughLine(createRng(1), 0, 5, 100, 5, { roughness: 0 }));
    for (const [, y] of flat) expect(y).toBe(5);
  });

  it('outlines stay within a few px of the shape', () => {
    for (let seed = 0; seed < 20; seed++)
      for (const d of [roughRect(createRng(seed), 0, 0, 300, 120, { radius: 12 }), roughEllipse(createRng(seed), 150, 60, 150, 60)])
        for (const [x, y] of pairs(d.stroke)) {
          expect(x).toBeGreaterThan(-9);
          expect(x).toBeLessThan(309);
          expect(y).toBeGreaterThan(-9);
          expect(y).toBeLessThan(129);
        }
  });

  it('shading stays inside, including concave shapes', () => {
    // An L: the top right quarter is empty.
    const l: Point[] = [[0, 0], [50, 0], [50, 50], [100, 50], [100, 100], [0, 100]];
    for (const angle of [-41, 0, 30, 90]) {
      const segs = hachure(l, 6, angle);
      expect(segs.length).toBeGreaterThan(8);
      for (const [x1, y1, x2, y2] of segs)
        for (let t = 0.05; t < 1; t += 0.1) {
          const x = x1 + (x2 - x1) * t;
          const y = y1 + (y2 - y1) * t;
          expect(x > 50.01 && y < 49.99, `${x},${y} at ${angle}`).toBe(false);
          expect(Math.min(x, y)).toBeGreaterThan(-0.01);
          expect(Math.max(x, y)).toBeLessThan(100.01);
        }
    }
  });

  it('survives degenerate sizes', () => {
    for (const fill of ['hachure', 'cross', 'zigzag', 'dots', 'solid'] as const)
      expect(sketchpad().rect(0, 0, 0, 0, { fill, tint: 'red' }).ellipse(0, 0, 0, 0, { fill }).line(5, 5, 5, 5).toString()).not.toMatch(/NaN|Infinity/);
  });
});

describe('Aurora', () => {
  it('stays in range over time and fades out at the sides', () => {
    const a = new Aurora(3, createRng(2));
    for (let i = 0; i < 200; i++) {
      a.step(0.5);
      for (let b = 0; b < 3; b++)
        for (let x = 0; x <= 1; x += 0.1) {
          const c = a.at(b, x);
          expect(c.a).toBeGreaterThanOrEqual(0);
          expect(c.a).toBeLessThanOrEqual(1);
          expect(c.len).toBeGreaterThan(0);
          expect(c.y).toBeGreaterThan(0);
          expect(c.y).toBeLessThan(1);
        }
      expect(a.at(1, 0).a).toBe(0);
    }
  });
});

describe('server safety', () => {
  it('aurora and sound are inert', () => {
    expect(() => {
      aurora().destroy();
      winter({ aurora: true }).destroy();
      const s = sound({ fire: true });
      s.play('pop');
      s.destroy();
    }).not.toThrow();
  });
});
