// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TableData, TableDataOptions, TableDataPage, TableDataRequest } from '../index';
import { flush, ids, mountView, orders, OrdersHost, renderedIds, type Order } from './data-source-fixtures';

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

/** Mounts the host and waits for `onMounted` and the first render. */
async function mountServer(options: TableDataOptions<Order>): Promise<TableData<Order>> {
  let found: TableData<Order> | undefined;
  mountView(() =>
    h(OrdersHost, {
      options,
      onSource: (source: TableData<Order>) => {
        found = source;
      },
    }),
  );
  await flush();
  if (found === undefined) throw new Error('The host did not render.');
  return found;
}

/** Gives the answer of a call and waits for the render. */
async function answer(call: Deferred | undefined, result: TableDataPage<Order>): Promise<void> {
  call?.resolve(result);
  await flush();
}

/** Mounts a server data source and answers its first call with the first page. */
async function mountLoaded(filterDelay?: number): Promise<{ source: TableData<Order>; calls: Deferred[] }> {
  const { calls, load } = serverLoad();
  const source = await mountServer({ load, defaultQuery: { pageSize: 10 }, filterDelay });
  expect(calls).toHaveLength(1);
  await answer(calls[0], page(1, 10));
  expect(source.rows.value).toHaveLength(10);
  return { source, calls };
}

/** Moves the fake clock and lets the watchers run. */
async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  await flush();
}

describe('useTableData, server', () => {
  it('loads once after mount, keeps the last rows while loading and ignores a late answer of an aborted call', async () => {
    const { calls, load } = serverLoad();
    const source = await mountServer({ load, defaultQuery: { pageSize: 10 } });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.request.query).toEqual(source.query.value);
    expect(source.loading.value).toBe(true);
    await answer(calls[0], page(1, 10));
    expect(renderedIds()).toEqual(ids(1, 10));
    expect([source.loading.value, source.length.value, source.pageCount.value]).toEqual([false, 25, 3]);

    await userEvent.click(screen.getByRole('button', { name: /Total/ }));
    await flush();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.sort).toEqual({ column: 'total', direction: 'ascending' });
    expect(calls[1]?.request.query.pageIndex).toBe(0);
    expect(calls[0]?.request.signal.aborted).toBe(true);
    expect(source.loading.value).toBe(true);
    expect(renderedIds()).toEqual(ids(1, 10));

    source.pageIndex.value = 1;
    await flush();
    expect(calls).toHaveLength(3);
    expect(calls[1]?.request.signal.aborted).toBe(true);
    await answer(calls[1], page(21, 25));
    expect(renderedIds()).toEqual(ids(1, 10));
    expect(source.loading.value).toBe(true);
    await answer(calls[2], page(11, 20));
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(source.loading.value).toBe(false);
  });

  it('ignores the rejection of an aborted call', async () => {
    const { calls, source } = await mountLoaded();
    source.pageIndex.value = 1;
    await flush();
    source.pageIndex.value = 2;
    await flush();
    calls[1]?.reject(new Error('aborted'));
    await flush();
    expect(source.error.value).toBeUndefined();
    expect(source.loading.value).toBe(true);
  });

  it('sets error on a rejection, keeps the rows, and a reload that resolves clears it', async () => {
    const { calls, source } = await mountLoaded();
    source.reload();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query).toEqual(calls[0]?.request.query);
    calls[1]?.reject(new Error('down'));
    await flush();
    expect(source.error.value).toBeInstanceOf(Error);
    expect(source.loading.value).toBe(false);
    expect(source.rows.value).toHaveLength(10);
    source.reload();
    expect(calls).toHaveLength(3);
    expect(source.error.value).toBeUndefined();
    await answer(calls[2], page(11, 20));
    expect(renderedIds()).toEqual(ids(11, 20));
    expect(source.error.value).toBeUndefined();
  });

  it('waits the filter delay after the last filter write and loads at once for a sort', async () => {
    const { calls, source } = await mountLoaded(300);
    vi.useFakeTimers();
    source.filterText.value = 'a';
    await advance(200);
    source.filterText.value = 'ab';
    source.setColumnFilter('status', 'paid');
    await advance(299);
    expect(calls).toHaveLength(1);
    await advance(1);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.filterText).toBe('ab');
    source.filterText.value = 'abc';
    await advance(100);
    source.sort.value = { column: 'id', direction: 'ascending' };
    await flush();
    expect(calls).toHaveLength(3);
    await advance(500);
    expect(calls).toHaveLength(3);
  });

  it('makes one load for three filterText writes and one for two setColumnFilter calls', async () => {
    const { calls, source } = await mountLoaded(300);
    vi.useFakeTimers();
    for (const text of ['a', 'ab', 'abc']) {
      source.filterText.value = text;
      await advance(200);
    }
    expect(calls).toHaveLength(1);
    await advance(100);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.request.query.filterText).toBe('abc');

    source.setColumnFilter('status', 'paid');
    await advance(200);
    source.setColumnFilter('total', 5);
    await advance(299);
    expect(calls).toHaveLength(2);
    await advance(1);
    expect(calls).toHaveLength(3);
    expect(calls[2]?.request.query.columnFilters.map((filter) => filter.column)).toEqual(['status', 'total']);
  });

  it('loads at once when one change sets the sort together with a filter, and again on reset', async () => {
    const { calls, source } = await mountLoaded(300);
    vi.useFakeTimers();
    source.sort.value = { column: 'id', direction: 'descending' };
    source.filterText.value = 'o';
    await flush();
    expect(calls).toHaveLength(2);
    source.reset();
    await flush();
    expect(calls).toHaveLength(3);
    await advance(500);
    expect(calls).toHaveLength(3);
  });

  it('calls load once with defaultQuery on reset', async () => {
    const { calls, source } = await mountLoaded();
    source.sort.value = { column: 'id', direction: 'descending' };
    await flush();
    expect(calls).toHaveLength(2);
    source.reset();
    await flush();
    expect(calls).toHaveLength(3);
    expect(calls[2]?.request.query).toEqual({
      sort: null,
      filterText: '',
      columnFilters: [],
      pageIndex: 0,
      pageSize: 10,
    });
  });

  it('renders no rows and loading false in the first render and aborts a call on unmount', async () => {
    const { calls, load } = serverLoad();
    const first: boolean[] = [];
    const view = mountView(() =>
      h(OrdersHost, {
        options: { load, defaultQuery: { pageSize: 10 } },
        onSource: (source: TableData<Order>) => {
          // Read in `setup`, before the component is mounted: the state of the first render.
          first.push(source.loading.value, source.rows.value.length > 0);
        },
      }),
    );
    expect(first).toEqual([false, false]);
    await flush();
    expect(calls).toHaveLength(1);
    view.unmount();
    expect(calls[0]?.request.signal.aborted).toBe(true);
  });
});
