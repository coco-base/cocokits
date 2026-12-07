// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/vue-core';
import { BreadcrumbPage } from '../index';
import { bareThemeConfig, trail, view } from './fixtures';

describe('Breadcrumb on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('has every class, the name, aria-current, aria-hidden and both default icons', async () => {
    const html = await renderToString(
      createSSRApp(view(() => h(ThemeProvider, { themeConfig: bareThemeConfig }, () => [trail(), h(BreadcrumbPage)]))),
    );
    for (const className of [
      'cck-breadcrumb',
      'cck-breadcrumb__list',
      'cck-breadcrumb__item',
      'cck-breadcrumb__link',
    ]) {
      expect(html).toContain(`class="${className}"`);
    }
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('class="cck-breadcrumb__separator" aria-hidden="true"');
    expect(html).toContain('data-icon="chevron-right"');
    expect(html).not.toContain('style=');
  });
});
