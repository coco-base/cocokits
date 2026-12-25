// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { TableConfigProvider, type TableConfig, type TableData, type TableDataOptions } from '../index';
import { ids, orders, OrdersHost, renderedIds, type Order } from './data-source-fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Mounted {
  readonly source: () => TableData<Order>;
  readonly pageEvents: () => number;
}

function mount(options: TableDataOptions<Order>, wrap?: (ui: ReactElement) => ReactElement): Mounted {
  let latest: TableData<Order> | undefined;
  let events = 0;
  const ui = (
    <OrdersHost
      options={options}
      onSource={(source) => {
        latest = source;
      }}
      onPageIndexChange={() => {
        events += 1;
      }}
    />
  );
  render(wrap === undefined ? ui : wrap(ui));
  return {
    source: () => {
      if (latest === undefined) throw new Error('The host did not render.');
      return latest;
    },
    pageEvents: () => events,
  };
}

describe('useTableData, local rows', () => {
  it('gives the first page, the length and the page count', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    expect(renderedIds()).toEqual(ids(1, 10));
    expect([host.source().length, host.source().pageCount]).toEqual([25, 3]);
    expect(host.source().filteredRows).toHaveLength(25);
  });

  it('moves to the next page with the paginator and fires no paginator event for its own writes', async () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(host.pageEvents()).toBe(1);
    act(() => {
      host.source().setFilterText('o1');
    });
    expect(host.source().pageIndex).toBe(0);
    expect(host.pageEvents()).toBe(1);
  });

  it('sets pageIndex 0 when a sort click or a write of filterText changes the query', async () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 2 } });
    expect(renderedIds()).toEqual(ids(21, 25));
    await userEvent.click(screen.getByRole('button', { name: /Total/ }));
    expect([host.source().pageIndex, host.source().sort?.column]).toEqual([0, 'total']);
    expect(renderedIds()).toEqual(ids(1, 25).reverse().slice(0, 10));
    act(() => {
      host.source().setPageIndex(1);
    });
    act(() => {
      host.source().setFilterText('o2');
    });
    expect(host.source().pageIndex).toBe(0);
  });

  it('keeps the page when pageIndex is written after the sort in one change, and resets it when written before', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    act(() => {
      host.source().setSort({ column: 'id', direction: 'descending' });
      host.source().setPageIndex(2);
    });
    expect(host.source().pageIndex).toBe(2);
    act(() => {
      host.source().setPageIndex(1);
      host.source().setSort(null);
    });
    expect(host.source().pageIndex).toBe(0);
  });

  it.each([
    {
      setter: 'setSort',
      write: (data: TableData<Order>) => {
        data.setSort({ column: 'id', direction: 'ascending' });
      },
      read: (data: TableData<Order>) => data.sort,
      expected: { column: 'id', direction: 'ascending' },
    },
    {
      setter: 'setFilterText',
      write: (data: TableData<Order>) => {
        data.setFilterText('o');
      },
      read: (data: TableData<Order>) => data.filterText,
      expected: 'o',
    },
    {
      setter: 'setColumnFilters',
      write: (data: TableData<Order>) => {
        data.setColumnFilters([{ column: 'status', value: 'paid' }]);
      },
      read: (data: TableData<Order>) => data.columnFilters,
      expected: [{ column: 'status', value: 'paid' }],
    },
  ])('$setter writes its field and sends the page back to 0', ({ write, read, expected }) => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 1 } });
    expect(host.source().pageIndex).toBe(1);
    act(() => {
      write(host.source());
    });
    expect(read(host.source())).toEqual(expected);
    expect(host.source().pageIndex).toBe(0);
  });

  it('keeps the page index inside the pages, at the start and after a write', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 5 } });
    expect(host.source().pageIndex).toBe(2);
    expect(host.source().query.pageIndex).toBe(2);
    act(() => {
      host.source().setPageIndex(9);
    });
    expect(host.source().pageIndex).toBe(2);
    expect(host.source().query.pageIndex).toBe(2);
  });

  it('keeps the clamped page after a write past the last page and a smaller page size', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 2 } });
    act(() => {
      host.source().setPageIndex(9);
    });
    act(() => {
      host.source().setPageSize(2);
    });
    expect([host.source().pageIndex, host.source().query.pageIndex]).toEqual([2, 2]);
  });

  it.each([
    { start: 'with 25 rows', first: orders, expected: 2 },
    { start: 'with no rows', first: [], expected: 0 },
  ])('keeps the clamped start page $start when 200 rows arrive', ({ first, expected }) => {
    const later = Array.from({ length: 200 }, (_, index) => ({
      id: `n${String(index)}`,
      status: 'open',
      total: index,
    }));
    let latest: TableData<Order> | undefined;
    const ui = (data: readonly Order[]): ReactElement => (
      <OrdersHost
        options={{ data, defaultQuery: { pageSize: 10, pageIndex: 5 } }}
        onSource={(source) => {
          latest = source;
        }}
      />
    );
    const view = render(ui(first));
    expect(latest?.pageIndex).toBe(expected);
    view.rerender(ui(later));
    expect(latest?.length).toBe(200);
    expect([latest?.pageIndex, latest?.query.pageIndex]).toEqual([expected, expected]);
  });

  it('writes pageIndex and pageSize with their setters', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    act(() => {
      host.source().setPageIndex(1);
      host.source().setPageSize(5);
    });
    expect([host.source().pageIndex, host.source().pageSize, host.source().pageCount]).toEqual([1, 5, 5]);
    expect(renderedIds()).toEqual(ids(6, 10));
  });

  it('filters by a column filter and removes it with an empty value', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    act(() => {
      host.source().setColumnFilter('status', 'paid');
    });
    expect(host.source().rows.every((order) => order.status === 'paid')).toBe(true);
    expect(host.source().length).toBe(10);
    act(() => {
      host.source().setColumnFilter('status', '');
    });
    expect(host.source().length).toBe(25);
    expect(host.source().columnFilters).toEqual([]);
  });

  it('reads the last page when the data shrinks below the page', () => {
    const options = { data: orders, defaultQuery: { pageSize: 10, pageIndex: 2 } };
    let latest: TableData<Order> | undefined;
    const ui = (data: readonly Order[]): ReactElement => (
      <OrdersHost
        options={{ ...options, data }}
        onSource={(source) => {
          latest = source;
        }}
      />
    );
    const view = render(ui(orders));
    expect(latest?.pageIndex).toBe(2);
    view.rerender(ui(orders.slice(0, 5)));
    expect(latest?.pageIndex).toBe(0);
    expect(latest?.pageCount).toBe(1);
    expect(latest?.query.pageIndex).toBe(0);
  });

  it('returns to defaultQuery with reset()', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 1 } });
    act(() => {
      host.source().setSort({ column: 'id', direction: 'descending' });
      host.source().setFilterText('o0');
    });
    act(() => {
      host.source().reset();
    });
    expect(host.source().query).toEqual({ sort: null, filterText: '', columnFilters: [], pageIndex: 1, pageSize: 10 });
  });

  it('keeps the identity of query while nothing changes', () => {
    const host = mount({ data: orders, defaultQuery: { pageSize: 10 } });
    const before = host.source().query;
    act(() => {
      host.source().setFilterText('');
      host.source().setColumnFilters([]);
      host.source().setSort(null);
      host.source().setPageIndex(0);
    });
    expect(host.source().query).toBe(before);
    act(() => {
      host.source().setPageSize(5);
    });
    expect(host.source().query).not.toBe(before);
  });

  it('shows every row without a page size', () => {
    const host = mount({ data: orders });
    expect(host.source().rows).toHaveLength(25);
    expect(host.source().pageCount).toBe(1);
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
    const host = mount({ defaultQuery: { pageSize: 10 } });
    expect([host.source().rows, host.source().length, host.source().loading]).toEqual([[], 0, false]);
    act(() => {
      host.source().setPageIndex(2);
    });
    expect(host.source().query.pageIndex).toBe(2);
    act(() => {
      host.source().setFilterText('x');
    });
    expect([host.source().query.filterText, host.source().query.pageIndex]).toEqual(['x', 0]);
    expect(error).not.toHaveBeenCalled();
  });

  it('logs one CocoKits error and uses data when both data and load are given', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = vi.fn(() => Promise.resolve({ rows: [], length: 0 }));
    const host = mount({ data: orders, load });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
    expect(host.source().length).toBe(25);
    expect(load).not.toHaveBeenCalled();
  });

  it('orders a column by a comparator named in the config', () => {
    const config: TableConfig = { comparators: { reverse: (a, b) => String(b).localeCompare(String(a)) } };
    const host = mount(
      { data: orders, columns: { status: { compare: 'reverse' } }, defaultQuery: { pageSize: 25 } },
      (ui) => <ConfigProvider table={config}>{ui}</ConfigProvider>,
    );
    act(() => {
      host.source().setSort({ column: 'status', direction: 'ascending' });
    });
    expect(host.source().rows[0]?.status).toBe('refunded');
  });

  it.each([
    { locale: 'de-DE', expected: ['ä', 'z'] },
    { locale: 'sv-SE', expected: ['z', 'ä'] },
  ])('sorts in the order of the app locale $locale', ({ locale, expected }) => {
    const host = mount(
      { data: [{ id: 'z' }, { id: 'ä' }] as never, defaultQuery: { sort: { column: 'id', direction: 'ascending' } } },
      (ui) => <ConfigProvider locale={locale}>{ui}</ConfigProvider>,
    );
    expect(host.source().rows.map((row) => row.id)).toEqual(expected);
  });
});

const open = (value: unknown): boolean => value === 'open';
const paid = (value: unknown): boolean => value === 'paid';
const pending = (value: unknown): boolean => value === 'pending';

describe('useTableData, a named rule by level', () => {
  const column = { status: { match: 'overdue' } };
  const app = (ui: ReactElement): ReactElement => (
    <ConfigProvider table={{ matchers: { overdue: open } }}>{ui}</ConfigProvider>
  );

  it.each([
    {
      level: 'the app-wide key',
      options: { columns: column },
      wrap: app,
      expected: 5,
      status: 'open',
    },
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
      wrap: (ui: ReactElement) => (
        <ConfigProvider table={{ matchers: { overdue: open } }}>
          <TableConfigProvider matchers={{ overdue: pending }}>{ui}</TableConfigProvider>
        </ConfigProvider>
      ),
      expected: 5,
      status: 'pending',
    },
  ])('resolves a named rule from $level', ({ options, wrap, expected, status }) => {
    const host = mount({ data: orders, ...options }, wrap);
    act(() => {
      host.source().setColumnFilter('status', 'x');
    });
    expect(host.source().length).toBe(expected);
    expect(host.source().rows.every((order) => order.status === status)).toBe(true);
  });

  it('ignores a provider placed inside the component around the Table only', () => {
    let latest: TableData<Order> | undefined;
    render(
      <ConfigProvider table={{ matchers: { overdue: open } }}>
        <OrdersHost
          options={{ data: orders, columns: column }}
          onSource={(source) => {
            latest = source;
          }}
          wrap={(table) => <TableConfigProvider matchers={{ overdue: pending }}>{table}</TableConfigProvider>}
        />
      </ConfigProvider>,
    );
    act(() => {
      latest?.setColumnFilter('status', 'x');
    });
    expect(latest?.rows.every((order) => order.status === 'open')).toBe(true);
    expect(latest?.length).toBe(5);
  });
});
