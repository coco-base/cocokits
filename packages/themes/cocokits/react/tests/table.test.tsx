// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Table as BaseTable } from '@cocokits/react/table';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Table, type TableRootProps, type TableRowProps } from '../src/index';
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
const example = (props: Partial<TableRootProps> = {}, row: Partial<TableRowProps> = {}): ReactElement => (
  <Table.Container>
    <Table.Root aria-label="Orders" {...props}>
      <Table.Body>
        <Table.Row value="a" {...row}>
          <Table.Cell>One</Table.Cell>
        </Table.Row>
        <Table.Row value="b">
          <Table.Cell>Two</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table.Root>
  </Table.Container>
);
const root = (container: HTMLElement): HTMLElement => {
  const element = container.querySelector<HTMLElement>('table.cck-table');
  if (!element) throw new Error('no .cck-table');
  return element;
};
const rows = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>('.cck-table__row'));

describe('theme table', () => {
  it('has a displayName on the themed parts and shares the base parts', () => {
    expect(Table.Root.displayName).toBe('Table.Root');
    expect(Table.Row.displayName).toBe('Table.Row');
    expect(Table.Container).toBe(BaseTable.Container);
    expect(Table.Cell).toBe(BaseTable.Cell);
    expect(Table.SortTrigger).toBe(BaseTable.SortTrigger);
    expect(Table.ExpandTrigger).toBe(BaseTable.ExpandTrigger);
  });

  it('renders the config defaults on the root', () => {
    const { container } = render(themed(example()));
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
      const { container, unmount } = render(themed(example({ [option]: value })));
      expect(root(container).getAttribute(attribute)).toBe(value);
      unmount();
    }
  });

  it.each(FLAGS)('renders %s as %s only when true', (option, attribute) => {
    const on = render(themed(example({ [option]: true })));
    expect(root(on.container).getAttribute(attribute)).toBe('');
    on.unmount();
    const off = render(themed(example({ [option]: false })));
    expect(root(off.container).hasAttribute(attribute)).toBe(false);
  });

  it('renders the options on the root only', () => {
    const all = Object.fromEntries(FLAGS.map(([option]) => [option, true]));
    const { container } = render(themed(example(all)));
    for (const name of ATTRIBUTES) expect(container.querySelectorAll(`[${name}]`)).toHaveLength(1);
  });

  it('removes an attribute with null', () => {
    const { container } = render(themed(example({ size: null, gridLines: null })));
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(root(container).hasAttribute('data-grid-lines')).toBe(false);
  });

  it('renders the row color for every value, on that row only', () => {
    for (const value of options.color.values) {
      const { container, unmount } = render(themed(example({}, { color: value })));
      expect(rows(container)[0]?.getAttribute('data-color')).toBe(value);
      expect(rows(container)[1]?.hasAttribute('data-color')).toBe(false);
      unmount();
    }
    const { container } = render(themed(example({}, { color: null })));
    expect(rows(container)[0]?.hasAttribute('data-color')).toBe(false);
  });

  it('lets the tone of rowConfig win over the color prop', () => {
    const { container } = render(
      themed(
        example(
          { rowConfig: (row) => (row.value === 'a' ? { tone: 'danger' } : {}) },
          {
            color: 'success',
          },
        ),
      ),
    );
    expect(rows(container)[0]?.getAttribute('data-color')).toBe('danger');
  });

  it('lets a provider override win over the default, and the own prop over the override', () => {
    const { container } = render(
      <ThemeProvider
        themeConfig={cocokitsThemeConfig}
        overrides={{ table: { size: 'lg', hoverEffect: true, color: 'warning' } }}
      >
        {example({ size: 'sm' })}
      </ThemeProvider>,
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

  it('keeps the base behaviour: the sort trigger changes the sort', async () => {
    const onSortChange = vi.fn();
    render(
      themed(
        <Table.Root aria-label="Orders" size="sm" onSortChange={onSortChange}>
          <Table.Header>
            <Table.HeaderRow>
              <Table.HeaderCell column="total">
                <Table.SortTrigger>Total</Table.SortTrigger>
              </Table.HeaderCell>
            </Table.HeaderRow>
          </Table.Header>
        </Table.Root>,
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: /total/i }));
    expect(onSortChange).toHaveBeenCalledWith(
      { column: 'total', direction: 'ascending' },
      expect.objectContaining({ reason: 'user' }),
    );
  });
});
