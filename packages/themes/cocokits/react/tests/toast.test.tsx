// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Toast } from '../src/index';

type Value = string | null | undefined;
const { placement } = cocokitsThemeConfig.components.toast;
// The prop is typed per option; the tests set one value at a time and read the attribute it renders.
const loose = (value: Value): never => value as never;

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

const ui = (value: Value, override?: string, themed = true): ReactElement => {
  const inner = (
    <Toast.Provider>
      <Toast.Viewport placement={loose(value)} />
    </Toast.Provider>
  );
  if (!themed) return inner;
  const overrides = override ? { toast: { placement: override } } : {};
  return (
    <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
      {inner}
    </ThemeProvider>
  );
};
const read = (): string | null | undefined =>
  document.querySelector('.cck-toast__viewport')?.getAttribute('data-placement');

describe('the Toast placement of the React theme (D3)', () => {
  it('has six values and the default bottom-end', () => {
    expect(placement.values).toEqual([
      'top-start',
      'top-center',
      'top-end',
      'bottom-start',
      'bottom-center',
      'bottom-end',
    ]);
    expect(placement.default).toBe('bottom-end');
  });

  it.each(placement.values)('shows the own prop %s', (value) => {
    render(ui(value));
    expect(read()).toBe(value);
  });

  it('shows the prop over the override', () => {
    render(ui('top-start', 'top-end'));
    expect(read()).toBe('top-start');
  });

  it('shows the ThemeProvider override when the prop sets none', () => {
    render(ui(undefined, 'top-center'));
    expect(read()).toBe('top-center');
  });

  it('shows the default when the prop and the override set none', () => {
    render(ui(undefined));
    expect(read()).toBe('bottom-end');
  });

  it.each([
    ['with no override', undefined],
    ['with an override', 'top-end'],
  ])('renders no data-placement for null, %s', (_name, override) => {
    render(ui(null, override));
    expect(document.querySelector('.cck-toast__viewport')).not.toBeNull();
    expect(read()).toBeNull();
  });

  it('renders no data-placement without a theme', () => {
    render(ui('top-end', undefined, false));
    expect(document.querySelector('.cck-toast__viewport')).not.toBeNull();
    expect(read()).toBeNull();
  });
});

describe('the Toast icon part of the React theme (D17)', () => {
  it('is the base part and renders the icon in a themed viewport', async () => {
    expect(Toast.Icon).toBeDefined();
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig}>
        <Toast.Provider>
          <Toast.Viewport placement="top-end">
            <Toast.Root toast={{ id: 'a', open: true, limited: false, icon: 'check', title: 'One' }}>
              <Toast.Icon>own</Toast.Icon>
              <Toast.Title />
            </Toast.Root>
          </Toast.Viewport>
        </Toast.Provider>
      </ThemeProvider>,
    );
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(read()).toBe('top-end');
    const icon = document.querySelector('.cck-toast__viewport .cck-toast__icon');
    expect(icon?.textContent).toBe('own');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });
});
