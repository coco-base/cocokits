import { isWritableSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideCckConfig } from '@cocokits/angular-core';
import { provideCckTableConfig, type TableDataPage, type TableDataRequest } from '../index';
import { hostOptions, orders, OrdersHost, renderedIds, type Order } from './data-source-fixtures';

async function setup(
  options: typeof hostOptions.current,
  providers: unknown[] = [],
  componentProviders: unknown[] = [],
): Promise<OrdersHost> {
  hostOptions.current = options;
  const view = await render(OrdersHost, {
    providers: providers as never[],
    componentProviders: componentProviders as never[],
    detectChangesOnRender: false,
  });
  view.fixture.autoDetectChanges();
  // A pending `load` keeps the app unstable, so a server test waits for its own calls instead.
  if (options.load === undefined) await view.fixture.whenStable();
  return view.fixture.componentInstance;
}

const ids = (from: number, to: number): string[] => orders.slice(from - 1, to).map((order) => order.id);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  hostOptions.current = {};
});

describe('CckTableDataSource, local rows', () => {
  it('gives the first page, the length and the page count', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10 } });
    expect(renderedIds()).toEqual(ids(1, 10));
    expect([host.source.length(), host.source.pageCount()]).toEqual([25, 3]);
    expect(host.source.filteredRows()).toHaveLength(25);
  });

  it('moves to the next page with the paginator and fires no paginator event for its own writes', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10 } });
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(host.pageEvents()).toBe(1);
    host.source.filterText.set('o1');
    expect(host.source.pageIndex()).toBe(0);
    expect(host.pageEvents()).toBe(1);
  });

  it('sets pageIndex 0 when a sort click or a write of filterText changes the query', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 2 } });
    expect(renderedIds()).toEqual(ids(21, 25));
    await userEvent.click(screen.getByRole('button', { name: /Total/ }));
    expect([host.source.pageIndex(), host.source.sort()?.column]).toEqual([0, 'total']);
    expect(renderedIds()).toEqual(ids(1, 25).reverse().slice(0, 10));
    host.source.pageIndex.set(1);
    host.source.filterText.set('o2');
    expect(host.source.pageIndex()).toBe(0);
  });

  it('keeps the page when pageIndex is written after the sort, and resets it when written before', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10 } });
    host.source.sort.set({ column: 'id', direction: 'descending' });
    host.source.pageIndex.set(2);
    expect(host.source.pageIndex()).toBe(2);
    host.source.pageIndex.set(1);
    host.source.sort.set(null);
    expect(host.source.pageIndex()).toBe(0);
  });

  it('filters by a column filter and removes it with an empty value', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10 } });
    host.source.setColumnFilter('status', 'paid');
    expect(host.source.rows().every((order) => order.status === 'paid')).toBe(true);
    expect(host.source.length()).toBe(10);
    host.source.setColumnFilter('status', '');
    expect(host.source.length()).toBe(25);
    expect(host.source.columnFilters()).toEqual([]);
  });

  it('gives a read-only view of pageIndex that cannot be written', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10 } });
    expect(isWritableSignal(host.source.pageIndex)).toBe(true);
    expect(isWritableSignal(host.source.pageIndex.asReadonly())).toBe(false);
  });

  it.each([
    { name: 'a write past the end, then a smaller page size', start: 2, rows: 25, write: 9, pageSize: 2, read: 2 },
    { name: 'a start page past the end, then more rows', start: 5, rows: 25, later: 200, read: 2 },
    { name: 'a start page with no rows, then rows', start: 5, rows: 0, later: 200, read: 0 },
  ])('keeps the clamped page after $name', async ({ start, rows, write, pageSize, later, read }) => {
    const rowsOf = (count: number): Order[] =>
      Array.from({ length: count }, (_, index) => ({ ...orders[index % orders.length], id: `r${String(index)}` }));
    const data = signal<readonly Order[]>(rowsOf(rows));
    const host = await setup({ data, defaultQuery: { pageSize: 10, pageIndex: start } });
    if (write !== undefined) host.source.pageIndex.set(write);
    expect(host.source.pageIndex()).toBe(read);
    if (pageSize !== undefined) host.source.pageSize.set(pageSize);
    if (later !== undefined) data.set(rowsOf(later));
    expect(host.source.pageIndex()).toBe(read);
  });

  it('reads the last page when the data shrinks below the page', async () => {
    const data = signal<readonly Order[]>(orders);
    const host = await setup({ data, defaultQuery: { pageSize: 10, pageIndex: 2 } });
    data.set(orders.slice(0, 5));
    expect(host.source.pageIndex()).toBe(0);
    expect(host.source.pageCount()).toBe(1);
  });

  it('keeps the page index inside the pages, for the start value and every write', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 5 } });
    expect(host.source.pageIndex()).toBe(2);
    expect(renderedIds()).toEqual(ids(21, 25));
    host.source.pageIndex.set(9);
    expect(host.source.pageIndex()).toBe(2);
    host.source.pageIndex.update((index) => index - 1);
    expect(host.source.pageIndex()).toBe(1);
  });

  it('returns to defaultQuery with reset()', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10, pageIndex: 1 } });
    host.source.sort.set({ column: 'id', direction: 'descending' });
    host.source.filterText.set('o0');
    host.source.reset();
    expect(host.source.query()).toEqual({ sort: null, filterText: '', columnFilters: [], pageIndex: 1, pageSize: 10 });
  });

  it('keeps the identity of query while nothing changes', async () => {
    const host = await setup({ data: orders, defaultQuery: { pageSize: 10 } });
    const before = host.source.query();
    host.source.filterText.set('');
    host.source.columnFilters.set([]);
    host.source.sort.set(null);
    expect(host.source.query()).toBe(before);
    host.source.pageSize.set(5);
    expect(host.source.query()).not.toBe(before);
  });

  it('shows every row without a page size', async () => {
    const host = await setup({ data: orders });
    expect(host.source.rows()).toHaveLength(25);
    expect(host.source.pageCount()).toBe(1);
  });

  it('gives every row a data-parity from its index and no index attribute', async () => {
    await setup({ data: orders, defaultQuery: { pageSize: 3 } });
    const rows = Array.from(document.querySelectorAll('tbody tr'));
    expect(rows.map((row) => row.getAttribute('data-parity'))).toEqual(['even', 'odd', 'even']);
    expect(rows.every((row) => row.getAttribute('index') === null)).toBe(true);
  });
});

describe('CckTableDataSource, query only and options', () => {
  it('keeps the query and the reset rule with no data and no load', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const host = await setup({ defaultQuery: { pageSize: 10 } });
    expect([host.source.rows(), host.source.length(), host.source.loading()]).toEqual([[], 0, false]);
    host.source.pageIndex.set(2);
    expect(host.source.query().pageIndex).toBe(2);
    host.source.filterText.set('x');
    expect(host.source.query().filterText).toBe('x');
    expect(host.source.pageIndex()).toBe(0);
    expect(host.source.query().pageIndex).toBe(0);
    expect(error).not.toHaveBeenCalled();
  });

  it('logs one CocoKits error and uses data when both data and load are given', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = vi.fn(() => Promise.resolve({ rows: [], length: 0 }));
    const host = await setup({ data: orders, load });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
    expect(host.source.length()).toBe(25);
    expect(load).not.toHaveBeenCalled();
  });

  it.each([
    {
      level: 'the app-wide key',
      options: { columns: { status: { match: 'overdue' } } },
      providers: [provideCckConfig({ table: { matchers: { overdue: (value) => value === 'open' } } })],
      componentProviders: [],
      expected: 5,
      first: undefined,
    },
    {
      level: 'the data source over the app-wide key',
      options: {
        columns: { status: { match: 'overdue' } },
        matchers: { overdue: (value: unknown) => value === 'paid' },
      },
      providers: [provideCckConfig({ table: { matchers: { overdue: (value) => value === 'open' } } })],
      componentProviders: [],
      expected: 10,
      first: undefined,
    },
    {
      level: 'a provider above the data source over the app-wide key',
      options: { columns: { status: { match: 'overdue' } } },
      providers: [provideCckConfig({ table: { matchers: { overdue: (value) => value === 'open' } } })],
      componentProviders: [provideCckTableConfig({ matchers: { overdue: (value) => value === 'pending' } })],
      expected: 5,
      first: 'pending',
    },
  ])('resolves a named rule from $level', async ({ options, providers, expected, componentProviders, first }) => {
    const host = await setup({ data: orders, ...options }, providers, componentProviders);
    host.source.setColumnFilter('status', 'x');
    expect(host.source.length()).toBe(expected);
    if (first !== undefined) expect(host.source.rows().every((order) => order.status === first)).toBe(true);
  });

  it('orders a column by a comparator named in the config', async () => {
    const host = await setup(
      { data: orders, columns: { status: { compare: 'reverse' } }, defaultQuery: { pageSize: 25 } },
      [
        provideCckConfig({
          table: { comparators: { reverse: (a, b) => String(b).localeCompare(String(a)) } },
        }),
      ],
    );
    host.source.sort.set({ column: 'status', direction: 'ascending' });
    expect(host.source.rows()[0]?.status).toBe('refunded');
  });

  it.each([
    { locale: 'de-DE', expected: ['ä', 'z'] },
    { locale: 'sv-SE', expected: ['z', 'ä'] },
  ])('sorts in the order of the app locale $locale', async ({ locale, expected }) => {
    const host = await setup(
      { data: [{ id: 'z' }, { id: 'ä' }] as never, defaultQuery: { sort: { column: 'id', direction: 'ascending' } } },
      [provideCckConfig({ locale })],
    );
    expect(host.source.rows().map((row) => row.id)).toEqual(expected);
  });
});

interface Deferred {
  readonly request: TableDataRequest;
  resolve: (page: TableDataPage<Order>) => void;
  reject: (reason: unknown) => void;
}

function serverLoad(): { calls: Deferred[]; load: (request: TableDataRequest) => Promise<TableDataPage<Order>> } {
  const calls: Deferred[] = [];
  return {
    calls,
    load: (request) =>
      new Promise((resolve, reject) => {
        calls.push({ request, resolve, reject });
      }),
  };
}

const page = (from: number, to: number): TableDataPage<Order> => ({ rows: orders.slice(from - 1, to), length: 25 });

describe('CckTableDataSource, server', () => {
  it('loads once after mount, keeps the last rows while loading and aborts the previous call', async () => {
    const { calls, load } = serverLoad();
    const host = await setup({ load, defaultQuery: { pageSize: 10 } });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    expect(calls[0]?.request.query).toEqual(host.source.query());
    expect(host.source.loading()).toBe(true);
    calls[0]?.resolve(page(1, 10));
    await vi.waitFor(() => {
      expect(renderedIds()).toEqual(ids(1, 10));
    });
    expect([host.source.loading(), host.source.length(), host.source.pageCount()]).toEqual([false, 25, 3]);

    await userEvent.click(screen.getByRole('button', { name: /Total/ }));
    await vi.waitFor(() => {
      expect(calls).toHaveLength(2);
    });
    expect(calls[1]?.request.query.sort).toEqual({ column: 'total', direction: 'ascending' });
    expect(host.source.loading()).toBe(true);
    expect(renderedIds()).toEqual(ids(1, 10));

    host.source.pageIndex.set(1);
    await vi.waitFor(() => {
      expect(calls).toHaveLength(3);
    });
    expect(calls[1]?.request.signal.aborted).toBe(true);
    calls[1]?.resolve(page(21, 25));
    vi.useFakeTimers();
    await vi.advanceTimersByTimeAsync(0);
    expect(renderedIds()).toEqual(ids(1, 10));
    expect(host.source.loading()).toBe(true);
    calls[2]?.resolve(page(11, 20));
    await vi.waitFor(() => {
      expect(renderedIds()).toEqual(ids(11, 20));
    });
  });

  it('sets error on a rejection, keeps the rows, and a reload that resolves clears it', async () => {
    const { calls, load } = serverLoad();
    const host = await setup({ load, defaultQuery: { pageSize: 10 } });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    calls[0]?.resolve(page(1, 10));
    await vi.waitFor(() => {
      expect(host.source.rows()).toHaveLength(10);
    });
    host.source.reload();
    await vi.waitFor(() => {
      expect(calls).toHaveLength(2);
    });
    expect(calls[1]?.request.query).toEqual(calls[0]?.request.query);
    calls[1]?.reject(new Error('down'));
    await vi.waitFor(() => {
      expect(host.source.error()).toBeDefined();
    });
    expect(host.source.rows()).toHaveLength(10);
    host.source.reload();
    await vi.waitFor(() => {
      expect(calls).toHaveLength(3);
    });
    calls[2]?.resolve(page(11, 20));
    await vi.waitFor(() => {
      expect(renderedIds()).toEqual(ids(11, 20));
    });
    expect(host.source.error()).toBeUndefined();
  });

  it('waits the filter delay after the last filter write and loads at once for a sort', async () => {
    const { calls, load } = serverLoad();
    const host = await setup({ load, defaultQuery: { pageSize: 10 }, filterDelay: 300 });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    calls[0]?.resolve(page(1, 10));
    await vi.waitFor(() => {
      expect(host.source.rows()).toHaveLength(10);
    });
    vi.useFakeTimers();
    host.source.filterText.set('a');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(200);
    host.source.filterText.set('ab');
    host.source.setColumnFilter('status', 'paid');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(299);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    TestBed.tick();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.filterText).toBe('ab');
    host.source.filterText.set('abc');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(100);
    host.source.sort.set({ column: 'id', direction: 'ascending' });
    TestBed.tick();
    expect(calls).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(500);
    TestBed.tick();
    expect(calls).toHaveLength(3);
  });

  it('waits for three filterText writes and for two setColumnFilter calls, each as one load', async () => {
    const { calls, load } = serverLoad();
    const host = await setup({ load, defaultQuery: { pageSize: 10 }, filterDelay: 300 });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    calls[0]?.resolve(page(1, 10));
    await vi.waitFor(() => {
      expect(host.source.rows()).toHaveLength(10);
    });
    vi.useFakeTimers();
    for (const text of ['a', 'ab', 'abc']) {
      host.source.filterText.set(text);
      TestBed.tick();
      await vi.advanceTimersByTimeAsync(200);
    }
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(100);
    TestBed.tick();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.filterText).toBe('abc');

    host.source.setColumnFilter('status', 'paid');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(200);
    host.source.setColumnFilter('total', 5);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(299);
    expect(calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    TestBed.tick();
    expect(calls).toHaveLength(3);
    expect(calls[2]?.request.query.columnFilters.map((filter) => filter.column)).toEqual(['status', 'total']);
  });

  it('loads at once when one change sets the sort together with a filter', async () => {
    const { calls, load } = serverLoad();
    const host = await setup({ load, defaultQuery: { pageSize: 10 }, filterDelay: 300 });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    calls[0]?.resolve(page(1, 10));
    await vi.waitFor(() => {
      expect(host.source.rows()).toHaveLength(10);
    });
    vi.useFakeTimers();
    host.source.sort.set({ column: 'id', direction: 'descending' });
    host.source.filterText.set('o');
    TestBed.tick();
    expect(calls).toHaveLength(2);
    host.source.reset();
    TestBed.tick();
    expect(calls).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(500);
    TestBed.tick();
    expect(calls).toHaveLength(3);
  });

  it('calls load once with defaultQuery on reset', async () => {
    const { calls, load } = serverLoad();
    const host = await setup({ load, defaultQuery: { pageSize: 10 } });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    calls[0]?.resolve(page(1, 10));
    await vi.waitFor(() => {
      expect(host.source.rows()).toHaveLength(10);
    });
    host.source.sort.set({ column: 'id', direction: 'descending' });
    await vi.waitFor(() => {
      expect(calls).toHaveLength(2);
    });
    host.source.reset();
    await vi.waitFor(() => {
      expect(calls).toHaveLength(3);
    });
    expect(calls[2]?.request.query).toEqual({
      sort: null,
      filterText: '',
      columnFilters: [],
      pageIndex: 0,
      pageSize: 10,
    });
  });

  it('renders no rows and loading false in the first client render', async () => {
    const { load } = serverLoad();
    hostOptions.current = { load, defaultQuery: { pageSize: 10 } };
    const view = await render(OrdersHost, { detectChangesOnRender: false });
    expect(renderedIds()).toEqual([]);
    expect(view.fixture.componentInstance.source.loading()).toBe(false);
  });
});
