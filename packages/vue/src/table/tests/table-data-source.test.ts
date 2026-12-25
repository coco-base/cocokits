// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen } from '@testing-library/vue';
import { defineComponent, h, isRef, shallowRef, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { providing } from '../../internal/tests/config-levels';
import {
  provideTableConfig,
  TableHeader,
  TableHeaderCell,
  TableHeaderRow,
  TableRoot,
  TableSortTrigger,
  useTableData,
  type TableConfig,
  type TableData,
  type TableDataOptions,
} from '../index';
import { flush, ids, mountView, orders, OrdersHost, renderedIds, type Order } from './data-source-fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Mounted {
  readonly source: TableData<Order>;
  readonly pageEvents: () => number;
}

/** Mounts the host; `wrap` puts providers above the component that calls `useTableData`. */
function mount(options: TableDataOptions<Order>, wrap?: (host: () => VNode) => VNode): Mounted {
  let found: TableData<Order> | undefined;
  let events = 0;
  const host = (): VNode =>
    h(OrdersHost, {
      options,
      onSource: (source: TableData<Order>) => {
        found = source;
      },
      onPageIndexChange: () => {
        events += 1;
      },
    });
  mountView(() => (wrap === undefined ? host() : wrap(host)));
  if (found === undefined) throw new Error('The host did not render.');
  return { source: found, pageEvents: () => events };
}

describe('useTableData, local rows', () => {
  it('gives the first page, the length and the page count', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    expect(renderedIds()).toEqual(ids(1, 10));
    expect([source.length.value, source.pageCount.value]).toEqual([25, 3]);
    expect(source.filteredRows.value).toHaveLength(25);
  });

  it('moves to the next page with the paginator and fires no paginator event for its own writes', async () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(host.pageEvents()).toBe(1);
    host.source.filterText.value = 'o1';
    await flush();
    expect(host.source.pageIndex.value).toBe(0);
    expect(host.pageEvents()).toBe(1);
  });

  it('sets pageIndex 0 when a sort click or a write of filterText changes the query', async () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 2 } });
    expect(renderedIds()).toEqual(ids(21, 25));
    await userEvent.click(screen.getByRole('button', { name: /Total/ }));
    expect([source.pageIndex.value, source.sort.value?.column]).toEqual([0, 'total']);
    expect(renderedIds()).toEqual(ids(1, 25).reverse().slice(0, 10));
    source.pageIndex.value = 1;
    source.filterText.value = 'o2';
    await flush();
    expect(source.pageIndex.value).toBe(0);
  });

  it('keeps the page when pageIndex is written after the sort in one change, and resets it when written before', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    source.sort.value = { column: 'id', direction: 'descending' };
    source.pageIndex.value = 2;
    expect(source.pageIndex.value).toBe(2);
    source.pageIndex.value = 1;
    source.sort.value = null;
    expect(source.pageIndex.value).toBe(0);
  });

  it.each([
    {
      field: 'sort',
      write: (data: TableData<Order>) => {
        data.sort.value = { column: 'id', direction: 'ascending' };
      },
      read: (data: TableData<Order>) => data.sort.value,
      expected: { column: 'id', direction: 'ascending' },
    },
    {
      field: 'filterText',
      write: (data: TableData<Order>) => {
        data.filterText.value = 'o';
      },
      read: (data: TableData<Order>) => data.filterText.value,
      expected: 'o',
    },
    {
      field: 'columnFilters',
      write: (data: TableData<Order>) => {
        data.columnFilters.value = [{ column: 'status', value: 'paid' }];
      },
      read: (data: TableData<Order>) => data.columnFilters.value,
      expected: [{ column: 'status', value: 'paid' }],
    },
  ])('writing $field changes it and sends the page back to 0', ({ write, read, expected }) => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 1 } });
    expect(source.pageIndex.value).toBe(1);
    write(source);
    expect(read(source)).toEqual(expected);
    expect(source.pageIndex.value).toBe(0);
  });

  it('keeps the page index inside the pages, at the start and after a write', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 5 } });
    expect([source.pageIndex.value, source.query.value.pageIndex]).toEqual([2, 2]);
    source.pageIndex.value = 9;
    expect([source.pageIndex.value, source.query.value.pageIndex]).toEqual([2, 2]);
  });

  const many: readonly Order[] = Array.from({ length: 200 }, (_, index) => ({
    id: `m${String(index)}`,
    status: 'open',
    total: index,
  }));

  it.each([
    {
      change: 'a write past the last page, then a smaller page size',
      start: orders,
      pageIndex: 2,
      before: (data: TableData<Order>) => {
        data.pageIndex.value = 9;
      },
      after: (data: TableData<Order>) => {
        data.pageSize.value = 2;
      },
      expected: [2, 2],
    },
    {
      change: 'a start value past the last page, then more rows',
      start: orders,
      pageIndex: 5,
      before: () => undefined,
      after: (_: TableData<Order>, rows: (next: readonly Order[]) => void) => {
        rows(many);
      },
      expected: [2, 2],
    },
    {
      change: 'a start value with no rows, then rows',
      start: [],
      pageIndex: 5,
      before: () => undefined,
      after: (_: TableData<Order>, rows: (next: readonly Order[]) => void) => {
        rows(many);
      },
      expected: [0, 0],
    },
    {
      change: 'reset() to a page past the last one, then a smaller page size',
      start: orders,
      pageIndex: 5,
      before: (data: TableData<Order>) => {
        data.pageIndex.value = 0;
        data.reset();
      },
      after: (data: TableData<Order>) => {
        data.pageSize.value = 2;
      },
      expected: [2, 2],
    },
  ])('keeps the page the user saw after $change', ({ start, pageIndex, before, after, expected }) => {
    const data = shallowRef<readonly Order[]>(start);
    const { source } = mount({ data, defaultQuery: { pageSize: 10, pageIndex } });
    before(source);
    expect(source.pageIndex.value).toBe(expected[0]);
    after(source, (next) => {
      data.value = next;
    });
    expect([source.pageIndex.value, source.query.value.pageIndex]).toEqual([expected[1], expected[1]]);
  });

  it('keeps the identity of query after a write past the last page and a reset() past it', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 5 } });
    const before = source.query.value;
    source.pageIndex.value = 9;
    source.pageIndex.value = 9;
    source.reset();
    expect(source.query.value).toBe(before);
  });

  it('writes pageIndex and pageSize through their refs', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    source.pageIndex.value = 1;
    source.pageSize.value = 5;
    expect([source.pageIndex.value, source.pageSize.value, source.pageCount.value]).toEqual([1, 5, 5]);
    expect(source.rows.value.map((order) => order.id)).toEqual(ids(6, 10));
  });

  it('filters by a column filter and removes it with an empty value', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    source.setColumnFilter('status', 'paid');
    expect(source.rows.value.every((order) => order.status === 'paid')).toBe(true);
    expect(source.length.value).toBe(10);
    source.setColumnFilter('status', '');
    expect(source.length.value).toBe(25);
    expect(source.columnFilters.value).toEqual([]);
  });

  it('reads the last page when the data shrinks below the page, and a regrow does not bring the old page back', () => {
    const data = shallowRef<readonly Order[]>(orders);
    const { source } = mount({ data, defaultQuery: { pageSize: 10, pageIndex: 2 } });
    expect(source.pageIndex.value).toBe(2);
    data.value = orders.slice(0, 5);
    expect(source.pageIndex.value).toBe(0);
    expect(source.pageCount.value).toBe(1);
    expect(source.query.value.pageIndex).toBe(0);
    data.value = orders;
    expect(source.pageIndex.value).toBe(0);
  });

  it('follows a getter over a ref for the data', () => {
    const rows = shallowRef<readonly Order[]>(orders.slice(0, 3));
    const { source } = mount({ data: () => rows.value });
    expect(source.length.value).toBe(3);
    rows.value = orders;
    expect(source.length.value).toBe(25);
  });

  it('returns to defaultQuery with reset()', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 1 } });
    source.sort.value = { column: 'id', direction: 'descending' };
    source.filterText.value = 'o0';
    source.reset();
    expect(source.query.value).toEqual({ sort: null, filterText: '', columnFilters: [], pageIndex: 1, pageSize: 10 });
  });

  it('keeps the identity of query while nothing changes', () => {
    const { source } = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    const before = source.query.value;
    source.filterText.value = '';
    source.columnFilters.value = [];
    source.sort.value = null;
    source.pageIndex.value = 0;
    expect(source.query.value).toBe(before);
    source.pageSize.value = 5;
    expect(source.query.value).not.toBe(before);
  });

  it('shows every row without a page size', () => {
    const { source } = mount({ data: orders });
    expect(source.rows.value).toHaveLength(25);
    expect(source.pageCount.value).toBe(1);
  });

  it('gives every row a data-parity from its index and no index attribute', () => {
    mount({ data: orders, defaultQuery: { pageSize: 3 } });
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    expect(rows.map((row) => row.getAttribute('data-parity'))).toEqual(['even', 'odd', 'even']);
    expect(rows.every((row) => row.getAttribute('index') === null)).toBe(true);
  });
});

describe('useTableData, query only and options', () => {
  it('keeps the query and the reset rule with no data and no load', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { source } = mount({ defaultQuery: { pageSize: 10 } });
    expect([source.rows.value, source.length.value, source.loading.value]).toEqual([[], 0, false]);
    source.pageIndex.value = 2;
    expect(source.query.value.pageIndex).toBe(2);
    source.filterText.value = 'x';
    expect([source.query.value.filterText, source.query.value.pageIndex]).toEqual(['x', 0]);
    expect(error).not.toHaveBeenCalled();
  });

  it('logs one CocoKits error and uses data when both data and load are given', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = vi.fn(() => Promise.resolve({ rows: [], length: 0 }));
    const { source } = mount({ data: orders, load });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
    expect(source.length.value).toBe(25);
    expect(load).not.toHaveBeenCalled();
  });

  it('orders a column by a comparator named in the config', () => {
    const config: TableConfig = { comparators: { reverse: (a, b) => String(b).localeCompare(String(a)) } };
    const { source } = mount(
      { data: orders, columns: { status: { compare: 'reverse' } }, defaultQuery: { pageSize: 25 } },
      (host) =>
        providing(() => {
          provideConfig({ table: config });
        }, host),
    );
    source.sort.value = { column: 'status', direction: 'ascending' };
    expect(source.rows.value[0]?.status).toBe('refunded');
  });

  it.each([
    { locale: 'de-DE', expected: ['ä', 'z'] },
    { locale: 'sv-SE', expected: ['z', 'ä'] },
  ])('sorts in the order of the app locale $locale', ({ locale, expected }) => {
    const { source } = mount(
      { data: [{ id: 'z' }, { id: 'ä' }] as never, defaultQuery: { sort: { column: 'id', direction: 'ascending' } } },
      (host) =>
        providing(() => {
          provideConfig({ locale });
        }, host),
    );
    expect(source.rows.value.map((row) => row.id)).toEqual(expected);
  });
});

const open = (value: unknown): boolean => value === 'open';
const paid = (value: unknown): boolean => value === 'paid';
const pending = (value: unknown): boolean => value === 'pending';

describe('useTableData, a named rule by level', () => {
  const column = { status: { match: 'overdue' } };
  const app = (host: () => VNode): VNode =>
    providing(() => {
      provideConfig({ table: { matchers: { overdue: open } } });
    }, host);

  it.each([
    { level: 'the app-wide key', options: { columns: column }, wrap: app, expected: 5, status: 'open' },
    {
      level: 'the data source over the app-wide key',
      options: { columns: column, matchers: { overdue: paid } },
      wrap: app,
      expected: 10,
      status: 'paid',
    },
    {
      level: 'a provider above the component over the app-wide key',
      options: { columns: column },
      wrap: (host: () => VNode) =>
        app(() =>
          providing(() => {
            provideTableConfig({ matchers: { overdue: pending } });
          }, host),
        ),
      expected: 5,
      status: 'pending',
    },
  ])('resolves a named rule from $level', ({ options, wrap, expected, status }) => {
    const { source } = mount({ data: orders, ...options }, wrap);
    source.setColumnFilter('status', 'x');
    expect(source.length.value).toBe(expected);
    expect(source.rows.value.every((order) => order.status === status)).toBe(true);
  });
});

describe('useTableData, as refs in a template', () => {
  it('returns a ref for every field, and v-model:sort bound to the destructured sort writes it', async () => {
    let fields: TableData<Order> | undefined;
    const Host = defineComponent({
      components: { TableRoot, TableHeader, TableHeaderRow, TableHeaderCell, TableSortTrigger },
      setup() {
        const source = useTableData<Order>({ data: orders });
        fields = source;
        return { sort: source.sort };
      },
      template: `<TableRoot aria-label="Orders" v-model:sort="sort"><TableHeader><TableHeaderRow>
        <TableHeaderCell column="id"><TableSortTrigger>Id</TableSortTrigger></TableHeaderCell>
        </TableHeaderRow></TableHeader></TableRoot><output>{{ sort ? sort.column + ' ' + sort.direction : 'none' }}</output>`,
    });
    const { container } = render(Host);
    const writable: (keyof TableData<Order>)[] = ['sort', 'filterText', 'columnFilters', 'pageIndex', 'pageSize'];
    const readOnly: (keyof TableData<Order>)[] = [
      'query',
      'rows',
      'filteredRows',
      'length',
      'pageCount',
      'loading',
      'error',
    ];
    expect([...writable, ...readOnly].every((name) => isRef(fields?.[name]))).toBe(true);
    expect(container.querySelector('output')?.textContent).toBe('none');
    await userEvent.click(screen.getByRole('button', { name: 'Id' }));
    expect(fields?.sort.value).toEqual({ column: 'id', direction: 'ascending' });
    expect(container.querySelector('output')?.textContent).toBe('id ascending');
  });

  it('ignores a provider placed inside the component, around the Table only', () => {
    let found: TableData<Order> | undefined;
    const Host = defineComponent({
      setup() {
        found = useTableData<Order>({ data: orders, columns: { status: { match: 'overdue' } } });
        return () =>
          providing(
            () => {
              provideTableConfig({ matchers: { overdue: pending } });
            },
            () => h(TableRoot),
          );
      },
    });
    mountView(() =>
      providing(
        () => {
          provideConfig({ table: { matchers: { overdue: open } } });
        },
        () => h(Host),
      ),
    );
    found?.setColumnFilter('status', 'x');
    expect(found?.length.value).toBe(5);
    expect(found?.rows.value.every((order) => order.status === 'open')).toBe(true);
  });
});
