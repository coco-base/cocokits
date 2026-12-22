import { compareValues, textMatcher } from '@cocokits/cdk/i18n';
import { getPageCount } from '../paginator';
import { sortRows } from './table';
import type {
  TableColumnFilter,
  TableColumnOptions,
  TableComparator,
  TableMatcher,
  TableQuery,
  TableQueryOptions,
  TableQueryResult,
} from './table.types';

declare const process: { readonly env: { readonly NODE_ENV?: string } };

/** Whether development-only messages are logged; the expression stays in this form so bundlers replace it. */
function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}

const reported = new Set<string>();

function reportOnce(key: string, message: string): void {
  if (reported.has(key) || !isDevelopment()) return;
  reported.add(key);
  console.error(message);
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  return value instanceof Date ? value.toISOString() : '';
}

function isOrdered(a: unknown, b: unknown): boolean {
  return (typeof a === 'number' && typeof b === 'number') || (a instanceof Date && b instanceof Date);
}

const equals: TableMatcher<unknown> = (value, filter, _row, locale) =>
  isOrdered(value, filter)
    ? compareValues(value, filter, locale) === 0
    : textMatcher(locale).equals(toText(value), toText(filter));

const isNil = (value: unknown): boolean => value === null || value === undefined;

function compareWith(value: unknown, filter: unknown, locale: string): number | null {
  return isNil(value) || isNil(filter) ? null : compareValues(value, filter, locale);
}

const ordering =
  (test: (order: number) => boolean): TableMatcher<unknown> =>
  (value, filter, _row, locale) => {
    const order = compareWith(value, filter, locale);
    return order !== null && test(order);
  };

/**
 * The built-in filter rules, named by what they test. Text rules ignore case and accents; `lt`, `lte`,
 * `gt` and `gte` compare numbers by value, dates by time and everything else as text.
 */
export const tableMatchers: Readonly<Record<string, TableMatcher<unknown>>> = {
  contains: (value, filter, _row, locale) => textMatcher(locale).contains(toText(value), toText(filter)),
  notContains: (value, filter, _row, locale) => !textMatcher(locale).contains(toText(value), toText(filter)),
  startsWith: (value, filter, _row, locale) => textMatcher(locale).startsWith(toText(value), toText(filter)),
  endsWith: (value, filter, _row, locale) => textMatcher(locale).endsWith(toText(value), toText(filter)),
  equals,
  notEquals: (value, filter, row, locale) => !equals(value, filter, row, locale),
  in: (value, filter, row, locale) =>
    (Array.isArray(filter) ? (filter as readonly unknown[]) : [filter]).some((item) =>
      equals(value, item, row, locale),
    ),
  lt: ordering((order) => order < 0),
  lte: ordering((order) => order <= 0),
  gt: ordering((order) => order > 0),
  gte: ordering((order) => order >= 0),
  between: (value, filter, _row, locale) => {
    const [min, max] = Array.isArray(filter) ? (filter as readonly unknown[]) : [];
    if (isNil(value)) return false;
    return (
      (isNil(min) || compareValues(value, min, locale) >= 0) && (isNil(max) || compareValues(value, max, locale) <= 0)
    );
  },
};

function readProperty(row: unknown, column: string): unknown {
  return typeof row === 'object' && row !== null ? (row as Readonly<Record<string, unknown>>)[column] : undefined;
}

function readColumn<Row>(row: Row, column: string, options: TableColumnOptions<Row> | undefined): unknown {
  return options?.getValue ? options.getValue(row) : readProperty(row, column);
}

/**
 * Tells whether a filter value filters nothing.
 *
 * @param value - The value of a column filter.
 * @returns `true` for `''`, `null`, `undefined` and an empty array.
 */
export function isEmptyTableFilterValue(value: unknown): boolean {
  return value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0);
}

function defaultMatch(value: unknown): string {
  if (typeof value === 'string') return 'contains';
  return Array.isArray(value) ? 'in' : 'equals';
}

function passesColumnFilter<Row>(row: Row, filter: TableColumnFilter, options: TableQueryOptions<Row>): boolean {
  const column = options.columns?.[filter.column];
  const name = filter.match ?? column?.match ?? defaultMatch(filter.value);
  const matcher = options.matchers?.[name] ?? tableMatchers[name];
  if (matcher === undefined) {
    reportOnce(
      `matcher:${name}`,
      `CocoKits: the table has no filter rule named "${name}". Add it to \`matchers\`. The filter matches no row.`,
    );
    return false;
  }
  return matcher(readColumn(row, filter.column, column), filter.value, row, options.locale);
}

function searchedValues<Row>(row: Row, options: TableQueryOptions<Row>): unknown[] {
  const columns = options.columns ?? {};
  const keys = new Set([...(typeof row === 'object' && row !== null ? Object.keys(row) : []), ...Object.keys(columns)]);
  const values: unknown[] = [];
  keys.forEach((key) => {
    if (columns[key]?.searchable === false) return;
    values.push(readColumn(row, key, columns[key]));
  });
  return values.filter((value) => typeof value === 'string' || typeof value === 'number');
}

function passesSearch<Row>(row: Row, text: string, options: TableQueryOptions<Row>): boolean {
  if (options.filterPredicate) return options.filterPredicate(row, text);
  const { contains } = textMatcher(options.locale);
  return searchedValues(row, options).some((value) => contains(String(value), text));
}

/**
 * Filters rows by the search text and the column filters. Pure: the input is never changed.
 *
 * A row stays when every column filter matches and the search matches. A filter with an empty value is skipped. An
 * unknown rule name logs one `CocoKits:` error per name in development and matches no row.
 *
 * @param rows - The rows.
 * @param query - The query; only `filterText` and `columnFilters` are read.
 * @param options - The locale, the columns, the named rules and the search predicate.
 * @returns The rows that pass, in their order.
 */
export function filterTableRows<Row>(
  rows: readonly Row[],
  query: Pick<TableQuery, 'filterText' | 'columnFilters'>,
  options: TableQueryOptions<Row>,
): Row[] {
  const filters = query.columnFilters.filter((filter) => !isEmptyTableFilterValue(filter.value));
  const text = query.filterText.trim();
  return rows.filter(
    (row) =>
      filters.every((filter) => passesColumnFilter(row, filter, options)) &&
      (text === '' || passesSearch(row, text, options)),
  );
}

/**
 * Takes one page of rows. Pure.
 *
 * @param rows - The rows.
 * @param pageIndex - The zero-based page.
 * @param pageSize - Rows per page; `undefined` keeps every row.
 * @returns A new array with the rows of the page.
 */
export function pageTableRows<Row>(rows: readonly Row[], pageIndex: number, pageSize: number | undefined): Row[] {
  if (pageSize === undefined) return [...rows];
  return rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
}

function resolveComparator<Row>(
  compare: TableColumnOptions<Row>['compare'],
  options: TableQueryOptions<Row>,
): TableComparator | undefined {
  if (typeof compare !== 'string') return compare;
  const named = options.comparators?.[compare];
  if (named === undefined) {
    reportOnce(
      `comparator:${compare}`,
      `CocoKits: the table has no comparator named "${compare}". Add it to \`comparators\`. The column sorts by value.`,
    );
  }
  return named;
}

/**
 * Filters, then sorts, then pages rows, in that order. Pure: the input is never changed.
 *
 * @param rows - The rows.
 * @param query - What the user asked of the rows.
 * @param options - The locale, the columns, the named rules and the search predicate.
 * @returns The rows of the page, every filtered row (sorted) and the count of the filtered rows.
 */
export function queryTableRows<Row>(
  rows: readonly Row[],
  query: TableQuery,
  options: TableQueryOptions<Row>,
): TableQueryResult<Row> {
  const filtered = filterTableRows(rows, query, options);
  const column = query.sort === null ? undefined : options.columns?.[query.sort.column];
  const filteredRows = sortRows(filtered, query.sort, {
    getValue: (row, id) => readColumn(row, id, options.columns?.[id]),
    compare: resolveComparator(column?.compare, options),
    locale: options.locale,
  });
  return {
    rows: pageTableRows(filteredRows, query.pageIndex, query.pageSize),
    filteredRows,
    length: filteredRows.length,
  };
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => sameValue(item, b[i]));
}

function sameFilters(a: readonly TableColumnFilter[], b: readonly TableColumnFilter[]): boolean {
  return (
    a === b ||
    (a.length === b.length &&
      a.every(
        (filter, i) =>
          filter.column === b.at(i)?.column &&
          filter.match === b.at(i)?.match &&
          sameValue(filter.value, b.at(i)?.value),
      ))
  );
}

/**
 * Tells whether a change of the query sends the page back to the first one.
 *
 * @param previous - The query before the change.
 * @param next - The query after the change.
 * @returns `true` when `sort`, `filterText` or `columnFilters` changed; `false` for `pageIndex` and `pageSize`.
 */
export function isTableQueryReset(previous: TableQuery, next: TableQuery): boolean {
  return (
    previous.sort?.column !== next.sort?.column ||
    previous.sort?.direction !== next.sort?.direction ||
    previous.filterText !== next.filterText ||
    !sameFilters(previous.columnFilters, next.columnFilters)
  );
}

/**
 * Keeps a page index inside the pages that exist.
 *
 * @param pageIndex - The zero-based page.
 * @param length - The count of all rows after the filters.
 * @param pageSize - Rows per page; `undefined` means one page.
 * @returns `pageIndex`, or the last page when it is past it; 0 when there is no page.
 */
export function clampTablePageIndex(pageIndex: number, length: number, pageSize: number | undefined): number {
  if (pageSize === undefined) return 0;
  return Math.max(0, Math.min(pageIndex, getPageCount(length, pageSize) - 1));
}

/** The query of a table nobody has changed: no sort, no search, no column filter, the first page, every row. */
export const defaultTableQuery: TableQuery = Object.freeze({
  sort: null,
  filterText: '',
  columnFilters: Object.freeze([]),
  pageIndex: 0,
  pageSize: undefined,
});

/**
 * Tells whether two queries are the same for the user: the same sort, search, column filters, page and size.
 *
 * @param a - One query.
 * @param b - The other query.
 * @returns `true` when nothing the user can see differs.
 */
export function isSameTableQuery(a: TableQuery, b: TableQuery): boolean {
  return !isTableQueryReset(a, b) && a.pageIndex === b.pageIndex && a.pageSize === b.pageSize;
}

/**
 * Changes some fields of a query. A change of `sort`, `filterText` or `columnFilters` sends `pageIndex` back to 0,
 * unless the same patch sets `pageIndex`. Pure: the input is never changed.
 *
 * @param previous - The query before the change.
 * @param patch - The fields to change.
 * @returns `previous` itself when the result is the same query, otherwise a new query.
 */
export function changeTableQuery(previous: TableQuery, patch: Partial<TableQuery>): TableQuery {
  const next: TableQuery = { ...previous, ...patch };
  const resets = !('pageIndex' in patch) && isTableQueryReset(previous, next);
  const result = resets ? { ...next, pageIndex: 0 } : next;
  return isSameTableQuery(previous, result) ? previous : result;
}

/**
 * Tells whether only the search text or the column filters changed, so a server data source waits for more typing.
 *
 * @param previous - The query before the change.
 * @param next - The query after the change.
 * @returns `true` when the filters changed, the sort and the page size did not, and the page is the same or the first.
 */
export function isTableFilterChange(previous: TableQuery, next: TableQuery): boolean {
  return (
    next.pageSize === previous.pageSize &&
    next.sort?.column === previous.sort?.column &&
    next.sort?.direction === previous.sort?.direction &&
    isTableQueryReset(previous, next) &&
    (next.pageIndex === previous.pageIndex || next.pageIndex === 0)
  );
}

/**
 * Sets or removes the filter of one column. Pure: the input is never changed.
 *
 * @param filters - The column filters now.
 * @param column - The column.
 * @param value - The new value; an empty value (see {@link isEmptyTableFilterValue}) removes the filter.
 * @param match - The rule name; left out, the column keeps its default rule.
 * @returns The filters of the other columns, then the new filter of this one.
 */
export function setTableColumnFilter(
  filters: readonly TableColumnFilter[],
  column: string,
  value: unknown,
  match?: string,
): TableColumnFilter[] {
  const others = filters.filter((filter) => filter.column !== column);
  if (isEmptyTableFilterValue(value)) return others;
  return [...others, match === undefined ? { column, value } : { column, value, match }];
}
