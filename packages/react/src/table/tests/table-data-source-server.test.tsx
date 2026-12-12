// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TableData, TableDataOptions, TableDataPage, TableDataRequest } from '../index';
import { ids, orders, OrdersHost, renderedIds, type Order } from './data-source-fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface Deferred {
  readonly request: TableDataRequest;
  resolve: (page: TableDataPage<Order>) => void;
  reject: (reason: unknown) => void;
}

/** A `load` whose answers the test gives when it wants. */
function serverLoad(): { calls: Deferred[]; load: NonNullable<TableDataOptions<Order>['load']> } {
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

async function mountServer(options: TableDataOptions<Order>): Promise<() => TableData<Order>> {
  let latest: TableData<Order> | undefined;
  await act(async () => {
    render(
      <OrdersHost
        options={options}
        onSource={(source) => {
          latest = source;
        }}
      />,
    );
    await Promise.resolve();
  });
  return () => {
    if (latest === undefined) throw new Error('The host did not render.');
    return latest;
  };
}

/** Mounts a server data source and answers its first call with the first page. */
async function mountLoaded(filterDelay?: number): Promise<{ source: () => TableData<Order>; calls: Deferred[] }> {
  const { calls, load } = serverLoad();
  const source = await mountServer({ load, defaultQuery: { pageSize: 10 }, filterDelay });
  expect(calls).toHaveLength(1);
  await act(async () => {
    calls[0]?.resolve(page(1, 10));
    await Promise.resolve();
  });
  expect(source().rows).toHaveLength(10);
  return { source, calls };
}

describe('useTableData, server', () => {
  it('loads once after mount, keeps the last rows while loading and ignores a late answer of an aborted call', async () => {
    const { calls, load } = serverLoad();
    const source = await mountServer({ load, defaultQuery: { pageSize: 10 } });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.request.query).toEqual(source().query);
    expect(source().loading).toBe(true);
    await act(async () => {
      calls[0]?.resolve(page(1, 10));
      await Promise.resolve();
    });
    expect(renderedIds()).toEqual(ids(1, 10));
    expect([source().loading, source().length, source().pageCount]).toEqual([false, 25, 3]);

    await userEvent.click(screen.getByRole('button', { name: /Total/ }));
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.sort).toEqual({ column: 'total', direction: 'ascending' });
    expect(calls[1]?.request.query.pageIndex).toBe(0);
    expect(calls[0]?.request.signal.aborted).toBe(true);
    expect(source().loading).toBe(true);
    expect(renderedIds()).toEqual(ids(1, 10));

    act(() => {
      source().setPageIndex(1);
    });
    expect(calls).toHaveLength(3);
    expect(calls[1]?.request.signal.aborted).toBe(true);
    await act(async () => {
      calls[1]?.resolve(page(21, 25));
      await Promise.resolve();
    });
    expect(renderedIds()).toEqual(ids(1, 10));
    expect(source().loading).toBe(true);
    await act(async () => {
      calls[2]?.resolve(page(11, 20));
      await Promise.resolve();
    });
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(source().loading).toBe(false);
  });

  it('ignores the rejection of an aborted call', async () => {
    const { calls, source } = await mountLoaded();
    act(() => {
      source().setPageIndex(1);
    });
    act(() => {
      source().setPageIndex(2);
    });
    await act(async () => {
      calls[1]?.reject(new Error('aborted'));
      await Promise.resolve();
    });
    expect(source().error).toBeUndefined();
    expect(source().loading).toBe(true);
  });

  it('sets error on a rejection, keeps the rows, and a reload that resolves clears it', async () => {
    const { calls, source } = await mountLoaded();
    act(() => {
      source().reload();
    });
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query).toEqual(calls[0]?.request.query);
    await act(async () => {
      calls[1]?.reject(new Error('down'));
      await Promise.resolve();
    });
    expect(source().error).toBeInstanceOf(Error);
    expect(source().loading).toBe(false);
    expect(source().rows).toHaveLength(10);
    act(() => {
      source().reload();
    });
    expect(calls).toHaveLength(3);
    expect(source().error).toBeUndefined();
    await act(async () => {
      calls[2]?.resolve(page(11, 20));
      await Promise.resolve();
    });
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(source().error).toBeUndefined();
  });

  it('waits the filter delay after the last filter write and loads at once for a sort', async () => {
    const { calls, source } = await mountLoaded(300);
    vi.useFakeTimers();
    act(() => {
      source().setFilterText('a');
    });
    await act(() => vi.advanceTimersByTimeAsync(200));
    act(() => {
      source().setFilterText('ab');
      source().setColumnFilter('status', 'paid');
    });
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(calls).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.filterText).toBe('ab');
    act(() => {
      source().setFilterText('abc');
    });
    await act(() => vi.advanceTimersByTimeAsync(100));
    act(() => {
      source().setSort({ column: 'id', direction: 'ascending' });
    });
    expect(calls).toHaveLength(3);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(calls).toHaveLength(3);
  });

  it('makes one load for three filterText writes and one for two setColumnFilter calls', async () => {
    const { calls, source } = await mountLoaded(300);
    vi.useFakeTimers();
    for (const text of ['a', 'ab', 'abc']) {
      act(() => {
        source().setFilterText(text);
      });
      await act(() => vi.advanceTimersByTimeAsync(200));
    }
    expect(calls).toHaveLength(1);
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.filterText).toBe('abc');

    act(() => {
      source().setColumnFilter('status', 'paid');
    });
    await act(() => vi.advanceTimersByTimeAsync(200));
    act(() => {
      source().setColumnFilter('total', 5);
    });
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(calls).toHaveLength(2);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(calls).toHaveLength(3);
    expect(calls[2]?.request.query.columnFilters.map((filter) => filter.column)).toEqual(['status', 'total']);
  });

  it('loads at once when one change sets the sort together with a filter, and again on reset', async () => {
    const { calls, source } = await mountLoaded(300);
    vi.useFakeTimers();
    act(() => {
      source().setSort({ column: 'id', direction: 'descending' });
      source().setFilterText('o');
    });
    expect(calls).toHaveLength(2);
    act(() => {
      source().reset();
    });
    expect(calls).toHaveLength(3);
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(calls).toHaveLength(3);
  });

  it('calls load once with defaultQuery on reset', async () => {
    const { calls, source } = await mountLoaded();
    act(() => {
      source().setSort({ column: 'id', direction: 'descending' });
    });
    expect(calls).toHaveLength(2);
    act(() => {
      source().reset();
    });
    expect(calls).toHaveLength(3);
    expect(calls[2]?.request.query).toEqual({
      sort: null,
      filterText: '',
      columnFilters: [],
      pageIndex: 0,
      pageSize: 10,
    });
  });

  it('renders no rows and loading false in the first client render and aborts a call on unmount', async () => {
    const { calls, load } = serverLoad();
    const seen: boolean[] = [];
    const view = render(
      <OrdersHost
        options={{ load, defaultQuery: { pageSize: 10 } }}
        onSource={(source) => {
          seen.push(source.loading);
        }}
      />,
    );
    expect(seen[0]).toBe(false);
    expect(renderedIds()).toEqual([]);
    await act(async () => {
      await Promise.resolve();
    });
    expect(calls).toHaveLength(1);
    view.unmount();
    expect(calls[0]?.request.signal.aborted).toBe(true);
  });
});
