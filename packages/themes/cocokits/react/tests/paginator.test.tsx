// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Paginator as BasePaginator } from '@cocokits/react/paginator';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Paginator, type PaginatorRootProps } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const options = cocokitsThemeConfig.components.paginator;
const example = (props: Partial<PaginatorRootProps> = {}): ReactElement => (
  <Paginator.Root length={237} pageSizeOptions={[10, 25, 50]} {...props}>
    <Paginator.PageSizeLabel />
    <Paginator.PageSize />
    <Paginator.RangeLabel />
    <Paginator.Controls>
      <Paginator.Previous />
      <Paginator.Next />
    </Paginator.Controls>
  </Paginator.Root>
);
const find = (container: HTMLElement, selector: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`no ${selector}`);
  return element;
};
const root = (container: HTMLElement): HTMLElement => find(container, '.cck-paginator');
const select = (container: HTMLElement): HTMLElement => find(container, '.cck-select');

describe('theme paginator', () => {
  it('has displayNames on the themed parts and shares the base parts', () => {
    expect(Paginator.Root.displayName).toBe('Paginator.Root');
    expect(Paginator.PageSize.displayName).toBe('Paginator.PageSize');
    expect(Object.keys(Paginator).sort()).toEqual(Object.keys(BasePaginator).sort());
    for (const part of Object.keys(BasePaginator).filter((name) => name !== 'Root' && name !== 'PageSize')) {
      expect(Paginator[part as keyof typeof Paginator]).toBe(BasePaginator[part as keyof typeof BasePaginator]);
    }
  });

  it('renders the config default on the root and gives the Select the same size', () => {
    const { container } = render(themed(example()));
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(select(container).getAttribute('data-size')).toBe('sm');
  });

  it.each(options.size.values)('moves size %s to the root and the Select', (value) => {
    const { container } = render(themed(example({ size: value })));
    expect(root(container).getAttribute('data-size')).toBe(value);
    expect(select(container).getAttribute('data-size')).toBe(value);
  });

  it('gives the page-size part no paginator attribute and renders the size twice only', () => {
    const { container } = render(themed(example({ size: 'md' })));
    expect(find(container, '.cck-paginator__page-size').hasAttribute('data-size')).toBe(false);
    expect(container.querySelectorAll('[data-size]')).toHaveLength(2);
  });

  it('removes the attribute with null and restores the default with undefined', () => {
    const { container, rerender } = render(themed(example({ size: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(select(container).hasAttribute('data-size')).toBe(false);
    rerender(themed(example({ size: undefined })));
    expect(root(container).getAttribute('data-size')).toBe('sm');
  });

  it('lets the provider override win over the default and the prop win over the override', () => {
    const wrap = (ui: ReactElement): ReactElement => (
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ paginator: { size: 'md' } }}>
        {ui}
      </ThemeProvider>
    );
    const first = render(wrap(example()));
    expect(root(first.container).getAttribute('data-size')).toBe('md');
    expect(select(first.container).getAttribute('data-size')).toBe('md');
    first.unmount();
    const second = render(wrap(example({ size: 'sm' })));
    expect(root(second.container).getAttribute('data-size')).toBe('sm');
    expect(select(second.container).getAttribute('data-size')).toBe('sm');
  });

  it('renders no theme data-* without a theme provider', () => {
    const { container } = render(example());
    expect(container.querySelectorAll('[data-size]')).toHaveLength(0);
  });
});
