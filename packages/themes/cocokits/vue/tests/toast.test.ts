// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { defineComponent, h, type Component } from 'vue';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { ToastIcon, ToastProvider, ToastRoot, ToastViewport } from '../src/index';

type Value = string | null | undefined;
const { placement } = cocokitsThemeConfig.components.toast;

beforeEach(() => {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
    this.style.display = 'none';
  };
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

/** A Provider and a themed Viewport, with or without a ThemeProvider and an override. */
function app(value: Value, override?: string, themed = true): Component {
  const inner = (): ReturnType<typeof h> =>
    h(ToastProvider, null, { default: () => h(ToastViewport, { placement: value as never }) });
  return defineComponent({
    setup: () => () =>
      themed
        ? h(
            ThemeProvider,
            { themeConfig: cocokitsThemeConfig, overrides: override ? { toast: { placement: override } } : {} },
            { default: inner },
          )
        : inner(),
  });
}

const read = (): string | null | undefined =>
  document.querySelector('.cck-toast__viewport')?.getAttribute('data-placement');

describe('the Toast placement of the Vue theme (D3)', () => {
  it.each(placement.values)('shows the own prop %s', async (value) => {
    render(app(value));
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(read()).toBe(value);
  });

  const cases: readonly (readonly [string, Value, string | undefined, boolean, string | null])[] = [
    ['the prop over the override', 'top-start', 'top-end', true, 'top-start'],
    ['the override when the prop sets none', undefined, 'top-center', true, 'top-center'],
    ['the default when nothing is set', undefined, undefined, true, 'bottom-end'],
    ['no attribute for null, no override', null, undefined, true, null],
    ['no attribute for null, with an override', null, 'top-end', true, null],
    ['no attribute without a theme', 'top-end', undefined, false, null],
  ];
  it.each(cases)('renders %s', async (_name, value, override, themed, expected) => {
    render(app(value, override, themed));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector('.cck-toast__viewport')).not.toBeNull();
    expect(read() ?? null).toBe(expected);
  });
});

describe('the Toast icon part of the Vue theme (D17)', () => {
  it('is exported and renders the icon in a themed viewport', async () => {
    expect(ToastIcon).toBeDefined();
    const toast = { id: 'a', open: true, limited: false, icon: 'check', title: 'One' } as never;
    render(
      defineComponent({
        setup: () => () =>
          h(
            ThemeProvider,
            { themeConfig: cocokitsThemeConfig },
            {
              default: () =>
                h(ToastProvider, null, {
                  default: () =>
                    h(
                      ToastViewport,
                      { placement: 'top-end' },
                      {
                        default: () =>
                          h(ToastRoot, { toast }, { default: () => h(ToastIcon, null, { default: () => 'own' }) }),
                      },
                    ),
                }),
            },
          ),
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 10));
    const icon = document.querySelector('.cck-toast__viewport .cck-toast__icon');
    expect(icon?.textContent).toBe('own');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });
});
