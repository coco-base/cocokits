// @vitest-environment node
import { createSSRApp, h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { one, pair } from './fixtures';

const render = (view: () => VNode): Promise<string> => renderToString(createSSRApp({ render: view }));

describe('Slider on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders one thumb already in place', async () => {
    const html = await render(() => one({ defaultValue: 25 }));
    expect(html).toContain('--slider-thumb-position:25%');
    expect(html).toContain('--slider-range-start:0%;--slider-range-end:25%');
    expect(html).toContain('<output');
    expect(html).toContain('type="range"');
    expect(html).toContain('value="25"');
    expect(html).toContain('data-orientation="horizontal"');
  });

  it('renders a range with the thumbs in place, start before end, the group role and the default names', async () => {
    const html = await render(() => pair());
    expect(html).toContain('role="group"');
    expect(html).toContain('data-thumb="start"');
    expect(html.indexOf('data-thumb="start"')).toBeLessThan(html.indexOf('data-thumb="end"'));
    expect(html).toContain('--slider-thumb-position:20%');
    expect(html).toContain('--slider-thumb-position:80%');
    expect(html).toContain('--slider-range-start:20%;--slider-range-end:80%');
    expect(html).toContain('aria-label="Minimum"');
    expect(html).toContain('aria-label="Maximum"');
    expect(html).toContain('20 – 80');
  });

  it('gives every id once, and the output points at the two inputs', async () => {
    const html = await render(() => pair());
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html).toContain(`for="${ids.join(' ')}"`);
  });

  it('renders a wrapped slider as one root element', async () => {
    const html = await render(() => h('div', [one()]));
    expect(html).toContain('<div class="cck-slider"');
  });
});
