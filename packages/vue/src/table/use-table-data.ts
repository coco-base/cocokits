import {
  computed,
  onMounted,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
  type WritableComputedRef,
} from 'vue';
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
import { isDevelopment, useLocale } from '@cocokits/vue-core';
import { useTableConfig } from './table.config';

/** What `useTableData` is made from. Give `data` for local rows, `load` for a server, or neither to keep only the query. */
export interface TableDataOptions<Row> {
  /**
   * The rows to filter, sort and page here: an array, a ref or a getter. It is read again when it changes.
   *
   * @remarks Give `data` or `load`, not both. With both, `data` is used and development logs an error.
   */
  readonly data?: MaybeRefOrGetter<readonly Row[]> | undefined;
  /**
   * Fetches one page for a query. `request.signal` aborts when a newer call replaces this one.
   *
   * @remarks Called in the browser only: after mount and again whenever `query` changes.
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

/**
 * What `useTableData` returns: a plain object of refs. Destructure it (`const { sort, rows } = useTableData(...)`) or
 * wrap it in `reactive()` to write `orders.sort` in a template.
 */
export interface TableData<Row> {
  /** The sorted column and its direction; `null` means no sort. Bind it with `v-model:sort` on `TableRoot`. */
  readonly sort: Ref<TableSort | null>;
  /** The search text. Writing it sends `pageIndex` back to 0. */
  readonly filterText: Ref<string>;
  /** The filters of the columns; a row must pass every one. Writing it sends `pageIndex` back to 0. */
  readonly columnFilters: Ref<readonly TableColumnFilter[]>;
  /** The zero-based page. */
  readonly pageIndex: Ref<number>;
  /** Rows per page; `undefined` shows every row. */
  readonly pageSize: Ref<number | undefined>;
  /** Everything the user asked of the rows. It is a new object only when a field changes. */
  readonly query: Readonly<Ref<TableQuery>>;
  /** The rows of the current page. */
  readonly rows: Readonly<Ref<readonly Row[]>>;
  /** Every row that passes the filters, sorted, before paging. The same as `rows` for a server. */
  readonly filteredRows: Readonly<Ref<readonly Row[]>>;
  /** The count of all rows that pass the filters. Give it to the paginator as `length`. */
  readonly length: Readonly<Ref<number>>;
  /** The count of pages for `length` and `pageSize`. */
  readonly pageCount: Readonly<Ref<number>>;
  /** Whether a call of `load` runs. The last rows stay while it runs. */
  readonly loading: Readonly<Ref<boolean>>;
  /** Why the last call of `load` failed; `undefined` when it did not. */
  readonly error: Readonly<Ref<unknown>>;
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
  readonly page: Readonly<Ref<TableDataPage<Row>>>;
  readonly loading: Readonly<Ref<boolean>>;
  readonly error: Readonly<Ref<unknown>>;
  readonly reload: () => void;
}

/**
 * The server half: the query released to `load` after the filter delay, one call at a time, the last page kept.
 * It starts in `onMounted`, which never runs on the server, so a server render holds the empty page.
 */
function useServedPage<Row>(
  load: TableDataOptions<Row>['load'],
  enabled: ComputedRef<boolean>,
  query: ComputedRef<TableQuery>,
  filterDelay: number,
): ServedPage<Row> {
  const page = shallowRef<TableDataPage<Row>>(EMPTY_PAGE);
  const loading = shallowRef(false);
  const error = shallowRef<unknown>(undefined);
  let released: TableQuery | undefined;
  let controller: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function run(request: TableQuery): void {
    if (load === undefined) return;
    controller?.abort();
    const own = new AbortController();
    controller = own;
    loading.value = true;
    error.value = undefined;
    new Promise<TableDataPage<Row>>((resolve) => {
      resolve(load({ query: request, signal: own.signal }));
    }).then(
      (answer) => {
        if (own.signal.aborted) return;
        page.value = answer;
        loading.value = false;
      },
      (reason: unknown) => {
        if (own.signal.aborted) return;
        error.value = reason;
        loading.value = false;
      },
    );
  }

  function release(next: TableQuery): void {
    released = next;
    run(next);
  }

  // One user action is one call: a change that is only filters waits `filterDelay`, any other loads at once.
  onMounted(() => {
    if (enabled.value) release(query.value);
    watch(query, (next, previous) => {
      clearTimeout(timer);
      if (!enabled.value) return;
      if (!onlyFilters(previous, next)) {
        release(next);
        return;
      }
      timer = setTimeout(() => {
        release(next);
      }, filterDelay);
    });
  });
  onScopeDispose(() => {
    clearTimeout(timer);
    controller?.abort();
  });

  return {
    page,
    loading,
    error,
    reload: () => {
      if (enabled.value && released !== undefined) run(released);
    },
  };
}

/**
 * The query, the rows and the loading state of one Table and its Paginator. Call it in `setup` and bind its refs:
 * `v-model:sort` on `TableRoot`, `pageIndex`, `pageSize` and `length` on the paginator.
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
 * // <TableRoot v-model:sort="orders.sort.value"> ... <TableRow v-for="(order, index) in orders.rows.value" :index="index">
 * @param options - The rows or the loader, the default query and the column rules.
 * @returns The refs of the query, the rows and the loading state, and three methods.
 */
export function useTableData<Row>(options: TableDataOptions<Row> = {}): TableData<Row> {
  const { load, columns, matchers, filterPredicate, filterDelay = DEFAULT_FILTER_DELAY } = options;
  const isLocal = options.data !== undefined;
  const data = computed(() => (options.data === undefined ? undefined : toValue(options.data)));
  const defaults: TableQuery = { ...START_QUERY, ...options.defaultQuery };
  const state = shallowRef<TableQuery>(defaults);
  const locale = useLocale();
  const config = useTableConfig();

  onMounted(() => {
    if (isLocal && load !== undefined && isDevelopment()) {
      console.error('CocoKits: give a table data source `data` or `load`, not both. It uses `data`.');
    }
  });

  const filtered = computed(() =>
    data.value === undefined
      ? undefined
      : queryTableRows(
          data.value,
          {
            sort: state.value.sort,
            filterText: state.value.filterText,
            columnFilters: state.value.columnFilters,
            pageIndex: 0,
            pageSize: undefined,
          },
          {
            locale: locale.value,
            columns,
            matchers: { ...config.value.matchers, ...matchers },
            comparators: config.value.comparators,
            filterPredicate,
          },
        ),
  );
  const length = computed(() => filtered.value?.length ?? 0);
  // Rows that shrink below the page move the page to the last one; the write below keeps a later regrow from
  // bringing the old page back.
  const pageIndex = computed(() =>
    filtered.value === undefined
      ? state.value.pageIndex
      : clampTablePageIndex(state.value.pageIndex, length.value, state.value.pageSize),
  );
  watch(
    pageIndex,
    (clamped) => {
      if (clamped !== state.value.pageIndex) state.value = changeQuery(state.value, { pageIndex: clamped });
    },
    { flush: 'sync' },
  );
  const query = computed<TableQuery>((previous) => {
    const next =
      pageIndex.value === state.value.pageIndex ? state.value : { ...state.value, pageIndex: pageIndex.value };
    return previous !== undefined && sameQuery(previous, next) ? previous : next;
  });

  const served = useServedPage<Row>(
    load,
    computed(() => !isLocal && load !== undefined),
    query,
    filterDelay,
  );
  const filteredRows = computed(() => filtered.value?.filteredRows ?? served.page.value.rows);
  const rows = computed(() =>
    filtered.value === undefined
      ? served.page.value.rows
      : pageTableRows(filteredRows.value, pageIndex.value, state.value.pageSize),
  );
  const total = computed(() => (filtered.value === undefined ? served.page.value.length : length.value));

  function field<Key extends keyof TableQuery>(key: Key): WritableComputedRef<TableQuery[Key]> {
    return computed({
      get: () => (key === 'pageIndex' ? pageIndex.value : state.value[key]) as TableQuery[Key],
      set: (next) => {
        state.value = changeQuery(state.value, { [key]: next });
      },
    });
  }

  return {
    sort: field('sort'),
    filterText: field('filterText'),
    columnFilters: field('columnFilters'),
    pageIndex: field('pageIndex'),
    pageSize: field('pageSize'),
    query,
    rows,
    filteredRows,
    length: total,
    pageCount: computed(() => getPageCount(total.value, state.value.pageSize ?? total.value)),
    loading: served.loading,
    error: served.error,
    setColumnFilter: (column, value, match) => {
      const others = state.value.columnFilters.filter((filter) => filter.column !== column);
      if (isEmptyValue(value)) {
        state.value = changeQuery(state.value, { columnFilters: others });
        return;
      }
      const filter: TableColumnFilter = match === undefined ? { column, value } : { column, value, match };
      state.value = changeQuery(state.value, { columnFilters: [...others, filter] });
    },
    reload: served.reload,
    reset: () => {
      if (!sameQuery(state.value, defaults)) state.value = defaults;
    },
  };
}
