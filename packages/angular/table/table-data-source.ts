import {
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  isSignal,
  linkedSignal,
  resource,
  signal,
  untracked,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { injectComponentConfig, injectLocale } from '@cocokits/angular-core';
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
import { CCK_TABLE_CONFIG, type CckTableConfig } from './table-config';

/** What `CckTableDataSource` is made from. Give `data` for local rows, `load` for a server, or neither to keep only the query. */
export interface CckTableDataSourceOptions<Row> {
  /**
   * The rows to filter, sort and page here, or a `Signal` of them.
   * @remarks Give `data` or `load`, not both. With both, `data` is used and development logs an error.
   */
  readonly data?: readonly Row[] | Signal<readonly Row[]> | undefined;
  /**
   * Fetches one page for a query. `request.signal` aborts when a newer call replaces this one.
   * @remarks Called in the browser only: after the first render and again whenever `query` changes.
   */
  readonly load?: ((request: TableDataRequest) => Promise<TableDataPage<Row>>) | undefined;
  /**
   * The query at the start and after `reset()`.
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
   * How long, in milliseconds, a server data source waits after the last change of `filterText` or `columnFilters` before it loads.
   * @defaultValue 300
   */
  readonly filterDelay?: number | undefined;
}

const DEFAULT_FILTER_DELAY = 300;
const NO_CONFIG: CckTableConfig = {};
const EMPTY_PAGE: TableDataPage<never> = { rows: [], length: 0 };

const isEmptyValue = (value: unknown): boolean =>
  value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0);

/** A query is the same when nothing the user can see changed; the data source keeps one object until then. */
const sameQuery = (a: TableQuery, b: TableQuery): boolean =>
  !isTableQueryReset(a, b) && a.pageIndex === b.pageIndex && a.pageSize === b.pageSize;

/**
 * The query, the rows and the loading state of one Table and its Paginator. Create it in a field initializer of your
 * component and bind its signals: `[(sort)]` on the table, `[(pageIndex)]`, `[(pageSize)]` and `[length]` on the paginator.
 *
 * It filters, sorts and pages the rows you give as `data`, or calls `load` to fetch them. Without either it only keeps
 * the query, and you render the rows your own fetch returns. A change of `sort`, `filterText` or `columnFilters` sends
 * `pageIndex` back to 0, and local rows shrinking below the page move `pageIndex` to the last page.
 *
 * @example
 * protected readonly orders = new CckTableDataSource<Order>({
 *   data: this.allOrders,
 *   defaultQuery: { pageSize: 10 },
 * });
 * // <table cckTable [(sort)]="orders.sort"> ... @for (order of orders.rows(); track order.id) { ... }
 */
export class CckTableDataSource<Row> {
  /** The sorted column and its direction; `null` means no sort. Bind it with `[(sort)]` on the table. */
  readonly sort: WritableSignal<TableSort | null>;
  /** The search text. */
  readonly filterText: WritableSignal<string>;
  /** The filters of the columns; a row must pass every one. */
  readonly columnFilters: WritableSignal<readonly TableColumnFilter[]>;
  /** The zero-based page. A change of `sort`, `filterText` or `columnFilters` sets it to 0. */
  readonly pageIndex: WritableSignal<number>;
  /** Rows per page; `undefined` shows every row. */
  readonly pageSize: WritableSignal<number | undefined>;
  /** Everything the user asked of the rows. It is a new object only when a field changes. */
  readonly query: Signal<TableQuery>;
  /** The rows of the current page. */
  readonly rows: Signal<readonly Row[]>;
  /** Every row that passes the filters, sorted, before paging. The same as `rows` for a server. */
  readonly filteredRows: Signal<readonly Row[]>;
  /** The count of all rows that pass the filters. Give it to the paginator as `length`. */
  readonly length: Signal<number>;
  /** The count of pages for `length` and `pageSize`. */
  readonly pageCount: Signal<number>;
  /** Whether a call of `load` runs. The last rows stay while it runs. */
  readonly loading: Signal<boolean>;
  /** Why the last call of `load` failed; `undefined` when it did not. */
  readonly error: Signal<unknown>;

  private readonly defaultQuery: TableQuery;
  private readonly reloads = signal(0);

  /**
   * @param options - The rows or the loader, the default query and the column rules.
   * Call it in an injection context: it reads the locale and the `table` config where it is created.
   */
  constructor(options: CckTableDataSourceOptions<Row> = {}) {
    const defaults: TableQuery = {
      sort: null,
      filterText: '',
      columnFilters: [],
      pageIndex: 0,
      pageSize: undefined,
      ...options.defaultQuery,
    };
    this.defaultQuery = defaults;
    const { data, load } = options;
    if (data !== undefined && load !== undefined && (typeof ngDevMode === 'undefined' || ngDevMode)) {
      console.error('CocoKits: give a table data source `data` or `load`, not both. It uses `data`.');
    }
    const isLocal = data !== undefined;
    const server = isLocal ? undefined : load;

    const locale = injectLocale();
    const config = injectComponentConfig('table', CCK_TABLE_CONFIG, NO_CONFIG);
    const queryOptions = computed(() => ({
      locale: locale(),
      columns: options.columns,
      matchers: { ...config().matchers, ...options.matchers },
      comparators: config().comparators,
      filterPredicate: options.filterPredicate,
    }));

    this.sort = signal(defaults.sort);
    this.filterText = signal(defaults.filterText);
    this.columnFilters = signal(defaults.columnFilters);
    this.pageSize = signal(defaults.pageSize);

    // The part of the query that sends the page back to the start; `pageIndex` is 0 and `pageSize` unset here.
    const resetKey = computed<TableQuery>(() => ({
      sort: this.sort(),
      filterText: this.filterText(),
      columnFilters: this.columnFilters(),
      pageIndex: 0,
      pageSize: undefined,
    }));

    const filtered = computed(() => {
      const rows = isSignal(data) ? data() : (data ?? []);
      return queryTableRows(rows, resetKey(), queryOptions());
    });
    const served = this.serve(server, options.filterDelay ?? DEFAULT_FILTER_DELAY);

    this.length = isLocal ? computed(() => filtered().length) : computed(() => served.page().length);
    this.filteredRows = isLocal ? computed(() => filtered().filteredRows) : computed(() => served.page().rows);
    this.pageCount = computed(() => getPageCount(this.length(), this.pageSize() ?? this.length()));

    // `set` of a linked signal brings it up to date first, so writing `sort` and then `pageIndex` keeps the page.
    this.pageIndex = linkedSignal<{ key: TableQuery; last: number }, number>({
      source: () => ({
        key: resetKey(),
        last: isLocal ? clampTablePageIndex(Number.MAX_SAFE_INTEGER, this.length(), this.pageSize()) : Infinity,
      }),
      computation: (source, previous) => {
        if (previous === undefined) return defaults.pageIndex;
        if (isTableQueryReset(previous.source.key, source.key)) return 0;
        return Math.min(previous.value, source.last);
      },
    });

    this.rows = isLocal
      ? computed(() => pageTableRows(filtered().filteredRows, this.pageIndex(), this.pageSize()))
      : computed(() => served.page().rows);
    this.query = computed<TableQuery>(
      () => ({
        sort: this.sort(),
        filterText: this.filterText(),
        columnFilters: this.columnFilters(),
        pageIndex: this.pageIndex(),
        pageSize: this.pageSize(),
      }),
      { equal: sameQuery },
    );
    this.loading = served.loading;
    this.error = served.error;
    served.watch(this.query);
  }

  /**
   * Sets the filter of one column, or removes it.
   *
   * @param column - The column id.
   * @param value - The filter value; an empty value (`''`, `null`, `undefined`, `[]`) removes the filter of the column.
   * @param match - The filter rule name; when not set, the column's own rule or the one that fits the value.
   * @example
   * orders.setColumnFilter('status', 'paid');
   */
  setColumnFilter(column: string, value: unknown, match?: string): void {
    this.columnFilters.update((filters) => {
      const others = filters.filter((filter) => filter.column !== column);
      if (isEmptyValue(value)) return others;
      return [...others, match === undefined ? { column, value } : { column, value, match }];
    });
  }

  /**
   * Loads the same query again. A server data source calls `load` once more; any other does nothing.
   * @example
   * orders.reload();
   */
  reload(): void {
    this.reloads.update((count) => count + 1);
  }

  /**
   * Puts the query back to `defaultQuery`.
   * @example
   * orders.reset();
   */
  reset(): void {
    this.sort.set(this.defaultQuery.sort);
    this.filterText.set(this.defaultQuery.filterText);
    this.columnFilters.set(this.defaultQuery.columnFilters);
    this.pageSize.set(this.defaultQuery.pageSize);
    this.pageIndex.set(this.defaultQuery.pageIndex);
  }

  /**
   * The server half: `load` on a `resource`, the query released to it after the filter delay, the last page kept.
   * Without `load` it holds an empty page and never loads.
   */
  private serve(
    load: CckTableDataSourceOptions<Row>['load'],
    filterDelay: number,
  ): {
    page: Signal<TableDataPage<Row>>;
    loading: Signal<boolean>;
    error: Signal<unknown>;
    watch: (query: Signal<TableQuery>) => void;
  } {
    // `load` never runs on the server and not in the first client render, so the markup is equal.
    const mounted = signal(false);
    const released = signal<TableQuery | undefined>(undefined);
    const call = resource({
      params: () => {
        const query = released();
        return load !== undefined && mounted() && query !== undefined
          ? { load, query, run: this.reloads() }
          : undefined;
      },
      loader: ({ params, abortSignal }) => params.load({ query: params.query, signal: abortSignal }),
    });
    const page = linkedSignal<TableDataPage<Row> | undefined, TableDataPage<Row>>({
      source: () => (call.hasValue() ? call.value() : undefined),
      computation: (value, previous) => value ?? previous?.value ?? EMPTY_PAGE,
    });
    const loading = computed(() => call.status() === 'loading' || call.status() === 'reloading');

    const watch = (query: Signal<TableQuery>): void => {
      if (load === undefined) return;
      afterNextRender(() => {
        released.set(untracked(query));
        mounted.set(true);
      });
      let seen: TableQuery | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      inject(DestroyRef).onDestroy(() => {
        clearTimeout(timer);
      });
      effect(() => {
        const next = query();
        const previous = seen;
        seen = next;
        if (previous === undefined || !mounted()) return;
        clearTimeout(timer);
        const onlyFilters =
          next.pageSize === previous.pageSize &&
          next.sort?.column === previous.sort?.column &&
          next.sort?.direction === previous.sort?.direction &&
          isTableQueryReset(previous, next) &&
          (next.pageIndex === previous.pageIndex || next.pageIndex === 0);
        if (onlyFilters) {
          timer = setTimeout(() => {
            released.set(untracked(query));
          }, filterDelay);
        } else {
          released.set(next);
        }
      });
    };
    return { page, loading, error: computed(() => call.error()), watch };
  }
}
