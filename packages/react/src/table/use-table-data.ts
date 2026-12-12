'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getPageCount } from '@cocokits/machines/paginator';
import {
  clampTablePageIndex,
  isTableQueryReset,
  pageTableRows,
  queryTableRows,
  type TableColumnFilter,
  type TableColumnOptions,
  type TableDataPage,
  type TableDataRequest,
  type TableMatcher,
  type TableQuery,
  type TableSort,
} from '@cocokits/machines/table';
import { useLocale } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { useTableConfig } from './table-config';

/** What `useTableData` is made from. Give `data` for local rows, `load` for a server, or neither to keep only the query. */
export interface TableDataOptions<Row> {
  /**
   * The rows to filter, sort and page here.
   *
   * @remarks Give `data` or `load`, not both. With both, `data` is used and development logs an error. Keep the array
   * the same between renders (state, `useMemo` or a constant), or the rows are worked out again on every render.
   */
  readonly data?: readonly Row[] | undefined;
  /**
   * Fetches one page for a query. `request.signal` aborts when a newer call replaces this one.
   *
   * @remarks Called in the browser only: after the first render and again whenever `query` changes.
   */
  readonly load?: ((request: TableDataRequest) => Promise<TableDataPage<Row>>) | undefined;
  /**
   * The query at the start and after `reset()`.
   *
   * @defaultValue { sort: null, filterText: '', columnFilters: [], pageIndex: 0, pageSize: undefined }
   */
  readonly defaultQuery?: Partial<TableQuery> | undefined;
  /** Per column id: how to read the value, how to compare it, its default filter rule and whether the search reads it. */
  readonly columns?: Readonly<Record<string, TableColumnOptions<Row>>> | undefined;
  /** Named filter rules. They win over the `matchers` of the config and the built-in rules of the same name. */
  readonly matchers?: Readonly<Record<string, TableMatcher<Row>>> | undefined;
  /** Replaces the built-in search. It receives the row and the trimmed search text. */
  readonly filterPredicate?: ((row: Row, filterText: string) => boolean) | undefined;
  /**
   * How long, in milliseconds, a server data source waits after the last change of `filterText` or `columnFilters`
   * before it loads.
   *
   * @defaultValue 300
   */
  readonly filterDelay?: number | undefined;
}

/** What `useTableData` returns: the query with a setter for each field, and the rows. */
export interface TableData<Row> {
  /** The sorted column and its direction; `null` means no sort. Give it to `Table.Root` as `sort`. */
  readonly sort: TableSort | null;
  /** Sets `sort` and sends `pageIndex` back to 0. Give it to `Table.Root` as `onSortChange`. */
  readonly setSort: (sort: TableSort | null) => void;
  /** The search text. */
  readonly filterText: string;
  /** Sets `filterText` and sends `pageIndex` back to 0. */
  readonly setFilterText: (text: string) => void;
  /** The filters of the columns; a row must pass every one. */
  readonly columnFilters: readonly TableColumnFilter[];
  /** Sets `columnFilters` and sends `pageIndex` back to 0. */
  readonly setColumnFilters: (filters: readonly TableColumnFilter[]) => void;
  /** The zero-based page. */
  readonly pageIndex: number;
  /** Sets `pageIndex`. */
  readonly setPageIndex: (index: number) => void;
  /** Rows per page; `undefined` shows every row. */
  readonly pageSize: number | undefined;
  /** Sets `pageSize`. */
  readonly setPageSize: (size: number | undefined) => void;
  /** Everything the user asked of the rows. It is a new object only when a field changes. */
  readonly query: TableQuery;
  /** The rows of the current page. */
  readonly rows: readonly Row[];
  /** Every row that passes the filters, sorted, before paging. The same as `rows` for a server. */
  readonly filteredRows: readonly Row[];
  /** The count of all rows that pass the filters. Give it to the paginator as `length`. */
  readonly length: number;
  /** The count of pages for `length` and `pageSize`. */
  readonly pageCount: number;
  /** Whether a call of `load` runs. The last rows stay while it runs. */
  readonly loading: boolean;
  /** Why the last call of `load` failed; `undefined` when it did not. */
  readonly error: unknown;
  /** Sets the filter of one column, or removes it with an empty value (`''`, `null`, `undefined`, `[]`). */
  readonly setColumnFilter: (column: string, value: unknown, match?: string) => void;
  /** Loads the same query again. A server data source calls `load` once more; any other does nothing. */
  readonly reload: () => void;
  /** Puts the query back to `defaultQuery`. */
  readonly reset: () => void;
}

const DEFAULT_FILTER_DELAY = 300;
const NO_ROWS: readonly never[] = [];
const EMPTY_PAGE: TableDataPage<never> = { rows: NO_ROWS, length: 0 };
const START_QUERY: TableQuery = { sort: null, filterText: '', columnFilters: [], pageIndex: 0, pageSize: undefined };

const isEmptyValue = (value: unknown): boolean =>
  value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0);

/** A query is the same when nothing the user can see changed; the data source keeps one object until then. */
const sameQuery = (a: TableQuery, b: TableQuery): boolean =>
  !isTableQueryReset(a, b) && a.pageIndex === b.pageIndex && a.pageSize === b.pageSize;

/**
 * Changes some fields of a query. A change of `sort`, `filterText` or `columnFilters` sends `pageIndex` back to 0,
 * unless the same change sets `pageIndex`. An equal result is the old object.
 */
function changeQuery(previous: TableQuery, patch: Partial<TableQuery>): TableQuery {
  const next: TableQuery = { ...previous, ...patch };
  const resets = !('pageIndex' in patch) && isTableQueryReset(previous, next);
  const result = resets ? { ...next, pageIndex: 0 } : next;
  return sameQuery(previous, result) ? previous : result;
}

/** Whether only `filterText` or `columnFilters` changed, so a server waits for more typing. */
const onlyFilters = (previous: TableQuery, next: TableQuery): boolean =>
  next.pageSize === previous.pageSize &&
  next.sort?.column === previous.sort?.column &&
  next.sort?.direction === previous.sort?.direction &&
  isTableQueryReset(previous, next) &&
  (next.pageIndex === previous.pageIndex || next.pageIndex === 0);

interface ServedPage<Row> {
  readonly page: TableDataPage<Row>;
  readonly loading: boolean;
  readonly error: unknown;
}

/**
 * The server half: the query released to `load` after the filter delay, one call at a time, the last page kept.
 * It does nothing without `load`, and effects never run on the server, so a server render holds the empty page.
 */
function useServedPage<Row>(
  load: TableDataOptions<Row>['load'],
  enabled: boolean,
  query: TableQuery,
  filterDelay: number,
): ServedPage<Row> & { readonly reload: () => void } {
  const [served, setServed] = useState<ServedPage<Row>>({ page: EMPTY_PAGE, loading: false, error: undefined });
  const [released, setReleased] = useState<TableQuery | undefined>(undefined);
  const [reloads, setReloads] = useState(0);
  const loader = useRef(load);
  const seen = useRef<TableQuery | undefined>(undefined);

  useEffect(() => {
    loader.current = load;
  });

  // One user action is one call: a change that is only filters waits `filterDelay`, any other loads at once.
  useEffect(() => {
    if (!enabled) return undefined;
    const previous = seen.current;
    seen.current = query;
    if (previous === undefined || !onlyFilters(previous, query)) {
      setReleased(query);
      return undefined;
    }
    const timer = setTimeout(() => {
      setReleased(query);
    }, filterDelay);
    return () => {
      clearTimeout(timer);
    };
  }, [enabled, query, filterDelay]);

  useEffect(() => {
    const run = loader.current;
    if (released === undefined || run === undefined) return undefined;
    const controller = new AbortController();
    setServed((current) => ({ ...current, loading: true, error: undefined }));
    new Promise<TableDataPage<Row>>((resolve) => {
      resolve(run({ query: released, signal: controller.signal }));
    }).then(
      (page) => {
        if (!controller.signal.aborted) setServed({ page, loading: false, error: undefined });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setServed((current) => ({ ...current, loading: false, error }));
      },
    );
    return () => {
      controller.abort();
    };
  }, [released, reloads]);

  const reload = useCallback(() => {
    if (enabled) setReloads((count) => count + 1);
  }, [enabled]);
  return { ...served, reload };
}

/**
 * The query, the rows and the loading state of one Table and its Paginator. Call it in your component and bind its
 * values: `sort` and `setSort` on `Table.Root`, `pageIndex`, `pageSize` and `length` on the paginator.
 *
 * It filters, sorts and pages the rows you give as `data`, or calls `load` to fetch them. Without either it only
 * keeps the query, and you render the rows your own fetch returns for `query`. A change of `sort`, `filterText` or
 * `columnFilters` sends `pageIndex` back to 0, and local rows shrinking below the page move `pageIndex` to the last
 * page. It reads the locale and the `table` config where you call it, not where the Table sits.
 *
 * On the server and in the first client render, a server data source holds no rows and `loading` is `false`: `load`
 * runs in the browser only.
 *
 * @example
 * const orders = useTableData<Order>({ data: allOrders, defaultQuery: { pageSize: 10 } });
 * <Table.Root aria-label="Orders" sort={orders.sort} onSortChange={orders.setSort}>
 *   <Table.Body>
 *     {orders.rows.map((order, index) => <Table.Row key={order.id} index={index}>...</Table.Row>)}
 *   </Table.Body>
 * </Table.Root>
 * @param options - The rows or the loader, the default query and the column rules.
 * @returns The query with its setters, the rows and the loading state.
 */
export function useTableData<Row>(options: TableDataOptions<Row> = {}): TableData<Row> {
  const { data, load, columns, matchers, filterPredicate, filterDelay = DEFAULT_FILTER_DELAY } = options;
  const isLocal = data !== undefined;
  const [defaults] = useState<TableQuery>(() => ({ ...START_QUERY, ...options.defaultQuery }));
  const [state, setState] = useState<TableQuery>(defaults);
  const locale = useLocale();
  const { matchers: configMatchers, comparators } = useTableConfig();
  const bothGiven = isLocal && load !== undefined;

  useEffect(() => {
    if (bothGiven && isDevelopment()) {
      console.error('CocoKits: give a table data source `data` or `load`, not both. It uses `data`.');
    }
  }, [bothGiven]);

  const { sort, filterText, columnFilters, pageSize } = state;
  const filtered = useMemo(
    () =>
      data === undefined
        ? undefined
        : queryTableRows(
            data,
            { sort, filterText, columnFilters, pageIndex: 0, pageSize: undefined },
            { locale, columns, matchers: { ...configMatchers, ...matchers }, comparators, filterPredicate },
          ),
    [data, sort, filterText, columnFilters, locale, columns, matchers, configMatchers, comparators, filterPredicate],
  );
  const length = filtered?.length ?? 0;
  // Rows that shrink below the page move the page to the last one, in the same render.
  const pageIndex = filtered === undefined ? state.pageIndex : clampTablePageIndex(state.pageIndex, length, pageSize);
  if (pageIndex !== state.pageIndex) setState((current) => changeQuery(current, { pageIndex }));
  const query = pageIndex === state.pageIndex ? state : { ...state, pageIndex };

  const served = useServedPage<Row>(load, !isLocal && load !== undefined, query, filterDelay);
  const filteredRows = filtered?.filteredRows ?? served.page.rows;
  const rows = filtered === undefined ? served.page.rows : pageTableRows(filteredRows, pageIndex, pageSize);
  const total = filtered === undefined ? served.page.length : length;

  const setSort = useCallback((next: TableSort | null) => {
    setState((current) => changeQuery(current, { sort: next }));
  }, []);
  const setFilterText = useCallback((next: string) => {
    setState((current) => changeQuery(current, { filterText: next }));
  }, []);
  const setColumnFilters = useCallback((next: readonly TableColumnFilter[]) => {
    setState((current) => changeQuery(current, { columnFilters: next }));
  }, []);
  const setPageIndex = useCallback((next: number) => {
    setState((current) => changeQuery(current, { pageIndex: next }));
  }, []);
  const setPageSize = useCallback((next: number | undefined) => {
    setState((current) => changeQuery(current, { pageSize: next }));
  }, []);
  const setColumnFilter = useCallback((column: string, value: unknown, match?: string) => {
    setState((current) => {
      const others = current.columnFilters.filter((filter) => filter.column !== column);
      if (isEmptyValue(value)) return changeQuery(current, { columnFilters: others });
      const filter: TableColumnFilter = match === undefined ? { column, value } : { column, value, match };
      return changeQuery(current, { columnFilters: [...others, filter] });
    });
  }, []);
  const reset = useCallback(() => {
    setState((current) => (sameQuery(current, defaults) ? current : defaults));
  }, [defaults]);

  return {
    sort,
    setSort,
    filterText,
    setFilterText,
    columnFilters,
    setColumnFilters,
    pageIndex,
    setPageIndex,
    pageSize,
    setPageSize,
    query,
    rows,
    filteredRows,
    length: total,
    pageCount: getPageCount(total, pageSize ?? total),
    loading: served.loading,
    error: served.error,
    setColumnFilter,
    reload: served.reload,
    reset,
  };
}
