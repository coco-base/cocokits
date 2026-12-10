// @vitest-environment node
import { createSSRApp, defineComponent, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { TableBody, TableCell, TableContainer, TableRoot, TableRow } from '../src/index';

const render = async (themedApp: boolean): Promise<string> => {
  const table = (): ReturnType<typeof h> =>
    h(TableContainer, null, () =>
      h(
        TableRoot as Component,
        { 'aria-label': 'Orders', size: 'sm', gridLines: 'full', hoverEffect: true, stickyHeader: true },
        () =>
          h(TableBody, null, () =>
            h(TableRow as Component, { value: 'a', color: 'danger' }, () => h(TableCell, null, () => 'One')),
          ),
      ),
    );
  return renderToString(
    createSSRApp(
      defineComponent({
        setup: () => () => (themedApp ? h(ThemeProvider, { themeConfig: cocokitsThemeConfig }, table) : table()),
      }),
    ),
  );
};

describe('theme table on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the options on the root and the color on the row', async () => {
    const html = await render(true);
    const root = /<table[^>]*cck-table"[^>]*>/.exec(html)?.[0] ?? '';
    for (const part of ['data-size="sm"', 'data-grid-lines="full"', 'data-hover-effect', 'data-sticky-header']) {
      expect(root).toContain(part);
    }
    expect(/<tr[^>]*cck-table__row[^>]*>/.exec(html)?.[0] ?? '').toContain('data-color="danger"');
  });

  it('renders no theme attribute without a provider', async () => {
    const html = await render(false);
    expect(/<table[^>]*cck-table"[^>]*>/.exec(html)?.[0] ?? '').not.toContain('data-size');
  });
});
