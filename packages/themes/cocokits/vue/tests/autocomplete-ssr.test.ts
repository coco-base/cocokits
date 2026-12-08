// @vitest-environment node
import { createSSRApp, defineComponent, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { AutocompleteRoot } from '../src/index';
import { autocompleteParts } from './autocomplete-parts';

const render = async (): Promise<string> =>
  renderToString(
    createSSRApp(
      defineComponent({
        setup: () => () =>
          h(ThemeProvider, { themeConfig: cocokitsThemeConfig }, () =>
            h(AutocompleteRoot as Component, { size: 'lg', indicator: 'checkbox', defaultValue: 'Apple' }, () =>
              autocompleteParts(),
            ),
          ),
      }),
    ),
  );

describe('theme autocomplete on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the size on the input, the text of the default value, the clear button and no list', async () => {
    const html = await render();
    const input = /<input[^>]*>/.exec(html)?.[0] ?? '';
    expect(input).toContain('data-size="lg"');
    expect(input).toContain('cck-autocomplete__input');
    expect(input).toContain('value="Apple"');
    expect(html).toContain('cck-autocomplete__clear');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('data-indicator');
  });
});
