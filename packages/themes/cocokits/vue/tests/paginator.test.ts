// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import * as base from '@cocokits/vue/paginator';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import * as theme from '../src/index';
import {
  PaginatorControls,
  PaginatorNext,
  PaginatorPageSize,
  PaginatorPageSizeLabel,
  PaginatorPrevious,
  PaginatorRangeLabel,
  PaginatorRoot,
} from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const options = cocokitsThemeConfig.components.paginator;
const example = (props: Record<string, unknown> = {}): VNode =>
  h(PaginatorRoot as Component, { length: 237, pageSizeOptions: [10, 25, 50], ...props }, () => [
    h(PaginatorPageSizeLabel),
    h(PaginatorPageSize),
    h(PaginatorRangeLabel),
    h(PaginatorControls, null, () => [h(PaginatorPrevious), h(PaginatorNext)]),
  ]);
const find = (container: Element, selector: string): Element => {
  const element = container.querySelector(selector);
  if (!element) throw new Error(`no ${selector}`);
  return element;
};
const root = (container: Element): Element => find(container, '.cck-paginator');
const select = (container: Element): Element => find(container, '.cck-select');

describe('theme paginator', () => {
  it('shares the base parts it does not theme', () => {
    expect(theme.PaginatorControls).toBe(base.PaginatorControls);
    expect(theme.PaginatorItem).toBe(base.PaginatorItem);
    expect(theme.PaginatorPageSize).not.toBe(base.PaginatorPageSize);
    expect(theme.PaginatorRoot).not.toBe(base.PaginatorRoot);
  });

  it('renders the config default on the root and gives the Select the same size', () => {
    const { container } = render(themed(() => example()));
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(select(container).getAttribute('data-size')).toBe('sm');
  });

  it.each(options.size.values)('moves size %s to the root and the Select', (value) => {
    const { container } = render(themed(() => example({ size: value })));
    expect(root(container).getAttribute('data-size')).toBe(value);
    expect(select(container).getAttribute('data-size')).toBe(value);
  });

  it('gives the page-size part no paginator attribute and renders the size twice only', () => {
    const { container } = render(themed(() => example({ size: 'md' })));
    expect(find(container, '.cck-paginator__page-size').hasAttribute('data-size')).toBe(false);
    expect(container.querySelectorAll('[data-size]')).toHaveLength(2);
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(() => example({ size: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(select(container).hasAttribute('data-size')).toBe(false);
  });

  it('lets a provider override win over the default, and the own option over the override', () => {
    const first = render(themed(() => example(), { paginator: { size: 'md' } }));
    expect(root(first.container).getAttribute('data-size')).toBe('md');
    expect(select(first.container).getAttribute('data-size')).toBe('md');
    first.unmount();
    const second = render(themed(() => example({ size: 'sm' }), { paginator: { size: 'md' } }));
    expect(root(second.container).getAttribute('data-size')).toBe('sm');
    expect(select(second.container).getAttribute('data-size')).toBe('sm');
  });

  it('renders no theme attribute without a provider', () => {
    const { container } = render(example());
    expect(container.querySelectorAll('[data-size]')).toHaveLength(0);
  });

  it('keeps the base behaviour: the page model moves on a press and the attributes fall through', () => {
    const seen: number[] = [];
    const { container } = render(
      themed(() => example({ id: 'pager', 'onUpdate:pageIndex': (value: number) => seen.push(value) })),
    );
    expect(root(container).id).toBe('pager');
    (find(container, '.cck-paginator__next') as HTMLElement).click();
    expect(seen).toEqual([1]);
  });
});
