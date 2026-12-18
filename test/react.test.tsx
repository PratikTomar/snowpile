import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Countdown, Fireplace, Fireworks, Frost, Icicles, Lights, Snow, Sweater } from '../src/react/index';
import { snow, winter } from '../src/index';

describe('server rendering', () => {
  it('renders every component without touching window', () => {
    const html = renderToString(
      <>
        <Snow accumulate="h1" />
        <Icicles>
          <nav>nav</nav>
        </Icicles>
        <Lights />
        <Fireplace />
        <Frost />
        <Fireworks auto={1} />
        <Countdown />
        <Sweater text="Hi">
          <p>knit</p>
        </Sweater>
      </>,
    );
    expect(html).toContain('<nav>nav</nav>');
    expect(html).toContain('<p>knit</p>');
  });

  it('effect functions return inert handles on the server', () => {
    const h = snow();
    expect(() => {
      h.shake();
      h.pause();
      h.destroy();
    }).not.toThrow();
    expect(() => winter({ snow: true, lights: true, frost: true }).destroy()).not.toThrow();
  });
});
