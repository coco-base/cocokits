// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/vue-core';
import { Skeleton } from '../index';
import { testThemeConfig, view } from './fixtures';

describe('Skeleton on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the span with the machine and theme attributes and no id or style', async () => {
    const html = await renderToString(
      createSSRApp(view(() => h(ThemeProvider, { themeConfig: testThemeConfig }, () => [h(Skeleton), h(Skeleton)]))),
    );
    expect(html.match(/<span /g)).toHaveLength(2);
    expect(html).toContain('class="cck-skeleton"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-shape="text"');
    expect(html).toContain('data-animation="pulse"');
    expect(html).not.toContain('style=');
    expect(html).not.toContain(' id=');
  });

  it('renders aria-hidden "true" over an author value', async () => {
    const html = await renderToString(createSSRApp(view(() => h(Skeleton, { 'aria-hidden': 'false' }))));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('aria-hidden="false"');
  });
});
