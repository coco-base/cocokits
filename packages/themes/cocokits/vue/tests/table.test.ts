// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TableCell as BaseTableCell } from '@cocokits/vue/table';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  TableBody,
  TableCell,
  TableContainer,
  TableDetailCell,
  TableDetailRow,
  TableExpandTrigger,
  TableHeader,
  TableHeaderCell,
  TableHeaderRow,
  TableRoot,
  TableRow,
  TableSortTrigger,
} from '../src/index';
import { themed } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const options = cocokitsThemeConfig.components.table;
const ATTRIBUTES = [
  'data-size',
  'data-grid-lines',
  'data-hover-effect',
  'data-striped',
  'data-sticky-header',
  'data-sticky-footer',
  'data-sticky-first-column',
  'data-sticky-last-column',
] as const;
const FLAGS = [
  ['hoverEffect', 'data-hover-effect'],
  ['striped', 'data-striped'],
  ['stickyHeader', 'data-sticky-header'],
  ['stickyFooter', 'data-sticky-footer'],
  ['stickyFirstColumn', 'data-sticky-first-column'],
  ['stickyLastColumn', 'data-sticky-last-column'],
] as const;
const example = (props: Record<string, unknown> = {}, row: Record<string, unknown> = {}): VNode =>
  h(TableContainer, null, () =>
    h(TableRoot as Component, { 'aria-label': 'Orders', ...props }, () =>
      h(TableBody, null, () => [
        h(TableRow as Component, { value: 'a', ...row }, () => h(TableCell, null, () => 'One')),
        h(TableRow as Component, { value: 'b' }, () => h(TableCell, null, () => 'Two')),
      ]),
    ),
  );
const root = (container: Element): Element => {
  const element = container.querySelector('table.cck-table');
  if (!element) throw new Error('no .cck-table');
  return element;
};
const rows = (container: Element): Element[] => Array.from(container.querySelectorAll('.cck-table__row'));

describe('theme table', () => {
  it('shares the base parts', () => {
    expect(TableCell).toBe(BaseTableCell);
  });

  it('renders the config defaults on the root', () => {
    const { container } = render(themed(() => example()));
    expect(root(container).getAttribute('data-size')).toBe('md');
    expect(root(container).getAttribute('data-grid-lines')).toBe('rows');
    for (const name of ATTRIBUTES.slice(2)) expect(root(container).hasAttribute(name)).toBe(false);
    for (const row of rows(container)) expect(row.hasAttribute('data-color')).toBe(false);
  });

  it.each([
    ['size', 'data-size'],
    ['gridLines', 'data-grid-lines'],
  ] as const)('moves %s to %s for every value', (option, attribute) => {
    for (const value of options[option].values) {
      const view = render(themed(() => example({ [option]: value })));
      expect(root(view.container).getAttribute(attribute)).toBe(value);
      view.unmount();
    }
  });

  it.each(FLAGS)('renders %s as %s only when true', (option, attribute) => {
    const on = render(themed(() => example({ [option]: true })));
    expect(root(on.container).getAttribute(attribute)).toBe('');
    on.unmount();
    const off = render(themed(() => example({ [option]: false })));
    expect(root(off.container).hasAttribute(attribute)).toBe(false);
  });

  it('renders the options on the root only', () => {
    const all = Object.fromEntries(FLAGS.map(([option]) => [option, true]));
    const { container } = render(themed(() => example(all)));
    for (const name of ATTRIBUTES) expect(container.querySelectorAll(`[${name}]`)).toHaveLength(1);
  });

  it('passes expandMode single to the base: opening a row closes the other', async () => {
    const row = (value: string): VNode[] => [
      h(TableRow as Component, { value }, () => h(TableCell, null, () => h(TableExpandTrigger))),
      h(TableDetailRow, { value }, () => h(TableDetailCell, { colspan: 1 }, () => `Detail ${value}`)),
    ];
    render(
      themed(() =>
        h(TableRoot as Component, { 'aria-label': 'Orders', expandMode: 'single' }, () =>
          h(TableBody, null, () => [...row('a'), ...row('b')]),
        ),
      ),
    );
    const triggers = screen.getAllByRole('button');
    await fireEvent.click(triggers[0]);
    await fireEvent.click(triggers[1]);
    await nextTick();
    expect(triggers.map((trigger) => trigger.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
  });

  it('passes the row index to the base: data-parity follows it', () => {
    const { container } = render(
      themed(() =>
        h(TableRoot as Component, { 'aria-label': 'Orders', striped: true }, () =>
          h(TableBody, null, () => [
            h(TableRow as Component, { value: 'a', index: 0 }, () => h(TableCell, null, () => 'One')),
            h(TableRow as Component, { value: 'b', index: 1 }, () => h(TableCell, null, () => 'Two')),
          ]),
        ),
      ),
    );
    expect(rows(container).map((row) => row.getAttribute('data-parity'))).toEqual(['even', 'odd']);
    expect(rows(container).some((row) => row.hasAttribute('index'))).toBe(false);
  });

  it('removes an attribute with null', () => {
    const { container } = render(themed(() => example({ size: null, gridLines: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(root(container).hasAttribute('data-grid-lines')).toBe(false);
  });

  it('renders the row color for every value, on that row only', () => {
    for (const value of options.color.values) {
      const view = render(themed(() => example({}, { color: value })));
      expect(rows(view.container)[0]?.getAttribute('data-color')).toBe(value);
      expect(rows(view.container)[1]?.hasAttribute('data-color')).toBe(false);
      view.unmount();
    }
    const { container } = render(themed(() => example({}, { color: null })));
    expect(rows(container)[0]?.hasAttribute('data-color')).toBe(false);
  });

  it('lets the tone of rowConfig win over the color option', () => {
    const rowConfig = (row: { value: string | undefined }): { tone?: string } =>
      row.value === 'a' ? { tone: 'danger' } : {};
    const { container } = render(themed(() => example({ rowConfig }, { color: 'success' })));
    expect(rows(container)[0]?.getAttribute('data-color')).toBe('danger');
  });

  it('lets a provider override win over the default, and the own option over the override', () => {
    const { container } = render(
      themed(() => example({ size: 'sm' }), { table: { size: 'lg', hoverEffect: true, color: 'warning' } }),
    );
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(root(container).getAttribute('data-hover-effect')).toBe('');
    expect(rows(container)[0]?.getAttribute('data-color')).toBe('warning');
  });

  it('renders no theme attribute without a provider', () => {
    const { container } = render(example({ size: 'lg', hoverEffect: true }, { color: 'danger' }));
    for (const name of ATTRIBUTES) expect(root(container).hasAttribute(name)).toBe(false);
    expect(rows(container)[0]?.hasAttribute('data-color')).toBe(false);
  });

  it('keeps the base behaviour: v-model:sort, the default sort and the attributes that fall through', async () => {
    const sort = ref<unknown>(null);
    const onUpdate = vi.fn();
    const header = (): VNode =>
      h(TableHeader, null, () =>
        h(TableHeaderRow, null, () =>
          h(TableHeaderCell, { column: 'total' }, () => h(TableSortTrigger, null, () => 'Total')),
        ),
      );
    const { container } = render(
      themed(() =>
        h(
          TableRoot as Component,
          {
            'aria-label': 'Orders',
            id: 'orders',
            sort: sort.value,
            'onUpdate:sort': (value: unknown) => {
              sort.value = value;
              onUpdate(value);
            },
          },
          header,
        ),
      ),
    );
    expect(root(container).id).toBe('orders');
    await fireEvent.click(screen.getByRole('button', { name: /total/i }));
    await nextTick();
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith({ column: 'total', direction: 'ascending' });
    expect(container.querySelector('th')?.getAttribute('aria-sort')).toBe('ascending');
  });

  it('keeps its own sort when no model is bound, and starts from defaultSort', async () => {
    const { container } = render(
      themed(() =>
        h(
          TableRoot as Component,
          { 'aria-label': 'Orders', defaultSort: { column: 'total', direction: 'descending' } },
          () =>
            h(TableHeader, null, () =>
              h(TableHeaderRow, null, () =>
                h(TableHeaderCell, { column: 'total' }, () => h(TableSortTrigger, null, () => 'Total')),
              ),
            ),
        ),
      ),
    );
    expect(container.querySelector('th')?.getAttribute('aria-sort')).toBe('descending');
    await fireEvent.click(screen.getByRole('button', { name: /total/i }));
    await nextTick();
    expect(container.querySelector('th')?.getAttribute('aria-sort')).not.toBe('descending');
  });
});
