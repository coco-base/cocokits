// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { ProgressRoot } from '../index';
import { example, view } from './fixtures';

const render = async (make: Parameters<typeof view>[0]): Promise<string> =>
  (await renderToString(createSSRApp(view(make)))).replace(/<!--.*?-->/g, '');

describe('Progress on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the filled markup: name link, value, text and the percent variable', async () => {
    const html = await render(() => example({ id: 'up', value: 42 }));
    expect(html).toContain('class="cck-progress"');
    expect(html).toContain('id="up"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-labelledby="up-label"');
    expect(html).toContain('aria-valuenow="42"');
    expect(html).toContain('aria-valuemin="0"');
    expect(html).toContain('aria-valuemax="100"');
    expect(html).toContain('aria-valuetext="42%"');
    expect(html).toContain('style="--progress-percent:42%;"');
    expect(html).toContain('<span class="cck-progress__label" id="up-label">Upload</span>');
    expect(html).toContain('<span class="cck-progress__value" aria-hidden="true">42%</span>');
  });

  it('renders an indeterminate progress without a value, text or variable', async () => {
    const html = await render(() => example({ id: 'up' }));
    expect(html).toContain('data-indeterminate>');
    expect(html).not.toContain('aria-valuenow');
    expect(html).not.toContain('aria-valuetext');
    expect(html).not.toContain('style=');
    expect(html).toContain('<span class="cck-progress__value" aria-hidden="true" data-indeterminate></span>');
  });

  it('prints the text of the app-wide locale', async () => {
    const app = createSSRApp(view(() => h(ProgressRoot, { id: 'up', value: 42.5, 'aria-label': 'x' })));
    provideConfig({ locale: 'de-DE', progress: { format: { style: 'percent', maximumFractionDigits: 1 } } }, app);
    expect(await renderToString(app)).toContain('aria-valuetext="42,5\u00a0%"');
  });
});
