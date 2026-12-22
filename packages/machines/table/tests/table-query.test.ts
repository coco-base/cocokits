import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  changeTableQuery,
  clampTablePageIndex,
  defaultTableQuery,
  filterTableRows,
  isEmptyTableFilterValue,
  isSameTableQuery,
  isTableFilterChange,
  isTableQueryReset,
  pageTableRows,
  queryTableRows,
  setTableColumnFilter,
  tableMatchers,
  type TableMatcher,
  type TableQuery,
  type TableQueryOptions,
} from '../index';

interface Order {
  readonly id: number;
  readonly name: string;
  readonly status: 'paid' | 'open' | 'pending';
  readonly total: number | null;
  readonly due?: Date;
}

const statuses = ['paid', 'open', 'pending'] as const;
const orders: readonly Order[] = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  name: i === 4 ? 'Café Noir' : `Order ${String(i + 1)}`,
  status: statuses[i % 3] ?? 'paid',
  total: (i % 5) * 50,
}));

const query = (over: Partial<TableQuery> = {}): TableQuery => ({
  sort: null,
  filterText: '',
  columnFilters: [],
  pageIndex: 0,
  pageSize: undefined,
  ...over,
});
const options: TableQueryOptions<Order> = { locale: 'en-US' };
const ids = (rows: readonly Order[]): number[] => rows.map((row) => row.id);

afterEach(() => vi.restoreAllMocks());

describe('queryTableRows', () => {
  it('filters, then sorts, then pages', () => {
    const result = queryTableRows(
      orders,
      query({
        columnFilters: [{ column: 'status', value: 'paid' }],
        sort: { column: 'id', direction: 'descending' },
        pageIndex: 1,
        pageSize: 3,
      }),
      options,
    );
    const paid = orders.filter((o) => o.status === 'paid').map((o) => o.id);
    expect(result.length).toBe(paid.length);
    expect(ids(result.filteredRows)).toEqual([...paid].reverse());
    expect(ids(result.rows)).toEqual([...paid].reverse().slice(3, 6));
  });

  it('gives items 11 to 20 for page 2 of size 10', () => {
    const result = queryTableRows(orders, query({ pageIndex: 1, pageSize: 10 }), options);
    expect(ids(result.rows)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(result.length).toBe(25);
    expect(result.filteredRows).toHaveLength(25);
  });

  it('returns every row when pageSize is undefined', () => {
    expect(queryTableRows(orders, query(), options).rows).toHaveLength(25);
    expect(pageTableRows(orders, 3, undefined)).toHaveLength(25);
  });

  it('never changes the input', () => {
    const input = Object.freeze([...orders]);
    queryTableRows(input, query({ sort: { column: 'total', direction: 'ascending' }, filterText: 'order' }), options);
    expect(ids(input)).toEqual(ids(orders));
  });

  it('reads the sorted column with getValue and compare as a function', () => {
    const columns = {
      status: {
        getValue: (row: Order) => row.status,
        compare: (a: unknown, b: unknown) => statuses.indexOf(a as never) - statuses.indexOf(b as never),
      },
    };
    const result = queryTableRows(orders, query({ sort: { column: 'status', direction: 'ascending' } }), {
      ...options,
      columns,
    });
    expect(result.filteredRows.slice(0, 9).every((row) => row.status === 'paid')).toBe(true);
  });

  it('resolves compare as the name of a comparator', () => {
    const comparators = { byLast: (a: unknown, b: unknown) => String(b).localeCompare(String(a)) };
    const result = queryTableRows(orders, query({ sort: { column: 'name', direction: 'ascending' } }), {
      ...options,
      columns: { name: { compare: 'byLast' } },
      comparators,
    });
    expect(result.filteredRows[0]?.name).toBe('Order 9');
  });

  it('sorts by value and logs once for an unknown comparator name', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const run = () =>
      queryTableRows(orders, query({ sort: { column: 'id', direction: 'ascending' } }), {
        ...options,
        columns: { id: { compare: 'noSuchComparator' } },
      });
    expect(ids(run().rows)[0]).toBe(1);
    run();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });
});

describe('filterTableRows', () => {
  it('ANDs two column filters', () => {
    const rows = filterTableRows(
      orders,
      query({
        columnFilters: [
          { column: 'status', value: 'paid' },
          { column: 'total', value: 100, match: 'gte' },
        ],
      }),
      options,
    );
    expect(rows.every((row) => row.status === 'paid' && (row.total ?? 0) >= 100)).toBe(true);
    expect(rows.length).toBeGreaterThan(0);
  });

  it.each([[''], [null], [undefined], [[]]])('skips a filter whose value is %j', (value) => {
    expect(filterTableRows(orders, query({ columnFilters: [{ column: 'status', value }] }), options)).toHaveLength(25);
  });

  it.each([
    { name: 'a string', value: 'PAID', ids: orders.filter((o) => o.status === 'paid') },
    { name: 'an array', value: ['paid', 'open'], ids: orders.filter((o) => o.status !== 'pending') },
    { name: 'a number', value: 100, ids: orders.filter((o) => o.total === 100) },
  ])('picks the rule by the type of $name', ({ value, ids: expected }) => {
    const column = typeof value === 'number' ? 'total' : 'status';
    expect(filterTableRows(orders, query({ columnFilters: [{ column, value }] }), options)).toEqual(expected);
  });

  it('uses the match of the column when the filter has none', () => {
    const rows = filterTableRows(orders, query({ columnFilters: [{ column: 'name', value: 'Order 1' }] }), {
      ...options,
      columns: { name: { match: 'startsWith' } },
    });
    expect(ids(rows)).toEqual([1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  });

  it('searches own string and number fields, trimmed, ignoring case and accents', () => {
    expect(ids(filterTableRows(orders, query({ filterText: '  CAFE ' }), options))).toEqual([5]);
    expect(ids(filterTableRows(orders, query({ filterText: '250' }), options))).toEqual([]);
    expect(ids(filterTableRows(orders, query({ filterText: '200' }), options))).toEqual(
      [5, 10, 15, 20, 25].filter((id) => orders[id - 1]?.total === 200),
    );
    expect(filterTableRows(orders, query({ filterText: '   ' }), options)).toHaveLength(25);
  });

  it('skips a column with searchable false and reads a column that is not a property', () => {
    const columns = {
      status: { searchable: false },
      label: { getValue: (row: Order) => `#${String(row.id)}-x` },
    };
    const text = (filterText: string) => ids(filterTableRows(orders, query({ filterText }), { ...options, columns }));
    expect(text('pending')).toEqual([]);
    expect(text('#7-x')).toEqual([7]);
  });

  it('reads a property through the getValue of its column in the search', () => {
    const columns = { name: { getValue: (row: Order) => row.name.toUpperCase() + '!' } };
    expect(ids(filterTableRows(orders, query({ filterText: 'noir!' }), { ...options, columns }))).toEqual([5]);
  });

  it('replaces the search with filterPredicate', () => {
    const filterPredicate = vi.fn((row: Order, text: string) => row.id === Number(text));
    expect(ids(filterTableRows(orders, query({ filterText: '3' }), { ...options, filterPredicate }))).toEqual([3]);
  });

  it('puts the matchers of the options before the built-ins', () => {
    const matchers: Record<string, TableMatcher<Order>> = {
      contains: () => false,
      overdue: (_v, _f, row) => row.id > 22,
    };
    expect(
      filterTableRows(orders, query({ columnFilters: [{ column: 'name', value: 'Order' }] }), { ...options, matchers }),
    ).toEqual([]);
    expect(
      ids(
        filterTableRows(orders, query({ columnFilters: [{ column: 'id', value: 1, match: 'overdue' }] }), {
          ...options,
          matchers,
        }),
      ),
    ).toEqual([23, 24, 25]);
  });

  it('logs one error per unknown name and matches nothing', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const filters = { columnFilters: [{ column: 'name', value: 'x', match: 'nope-one' }] };
    expect(filterTableRows(orders, query(filters), options)).toEqual([]);
    expect(filterTableRows(orders, query(filters), options)).toEqual([]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0]?.[0])).toContain('nope-one');
  });
});

describe('tableMatchers', () => {
  const day = (n: number) => new Date(Date.UTC(2026, 0, n));
  const cases: readonly [string, unknown, unknown, unknown, boolean][] = [
    ['contains', 'Café Noir', 'CAFE', 'en-US', true],
    ['contains', 'Café Noir', 'tea', 'en-US', false],
    ['notContains', 'Café Noir', 'tea', 'en-US', true],
    ['notContains', 'Café Noir', 'noir', 'en-US', false],
    ['startsWith', 'Café Noir', 'cafe', 'en-US', true],
    ['startsWith', 'Café Noir', 'noir', 'en-US', false],
    ['endsWith', 'Café Noir', 'NOIR', 'en-US', true],
    ['endsWith', 'Café Noir', 'cafe', 'en-US', false],
    ['equals', 'ABC', 'abc', 'en-US', true],
    ['equals', 'ABC', 'abd', 'en-US', false],
    ['equals', 5, 5, 'en-US', true],
    ['equals', day(1), day(1), 'en-US', true],
    ['equals', day(1), day(2), 'en-US', false],
    ['notEquals', 'ABC', 'abd', 'en-US', true],
    ['notEquals', 'ABC', 'abc', 'en-US', false],
    ['in', 'paid', ['open', 'PAID'], 'en-US', true],
    ['in', 'paid', ['open'], 'en-US', false],
    ['lt', 2, 10, 'en-US', true],
    ['lt', 10, 10, 'en-US', false],
    ['lte', 10, 10, 'en-US', true],
    ['lte', 11, 10, 'en-US', false],
    ['gt', day(3), day(2), 'en-US', true],
    ['gt', day(2), day(2), 'en-US', false],
    ['gte', 'item 10', 'item 2', 'en-US', true],
    ['gte', 'item 1', 'item 2', 'en-US', false],
    ['gt', null, 1, 'en-US', false],
    ['between', 5, [1, 10], 'en-US', true],
    ['between', 1, [1, 10], 'en-US', true],
    ['between', 10, [1, 10], 'en-US', true],
    ['between', 11, [1, 10], 'en-US', false],
    ['between', 11, [1, null], 'en-US', true],
    ['between', -5, [null, 3], 'en-US', true],
    ['between', 5, [null, 3], 'en-US', false],
    ['between', null, [1, 3], 'en-US', false],
  ];
  it.each(cases)('%s(%j, %j) is %s', (name, value, filter, locale, expected) => {
    expect(tableMatchers[name]?.(value, filter, {}, locale as string)).toBe(expected);
  });

  it('has the twelve names', () => {
    expect(Object.keys(tableMatchers).sort()).toEqual(
      [
        'between',
        'contains',
        'endsWith',
        'equals',
        'gt',
        'gte',
        'in',
        'lt',
        'lte',
        'notContains',
        'notEquals',
        'startsWith',
      ].sort(),
    );
  });
});

describe('isTableQueryReset and clampTablePageIndex', () => {
  const same = query({ sort: { column: 'a', direction: 'ascending' }, columnFilters: [{ column: 'a', value: [1] }] });
  it.each([
    { name: 'sort', next: { ...same, sort: { column: 'a', direction: 'descending' } as const }, reset: true },
    { name: 'sort cleared', next: { ...same, sort: null }, reset: true },
    { name: 'filterText', next: { ...same, filterText: 'x' }, reset: true },
    { name: 'columnFilters', next: { ...same, columnFilters: [{ column: 'a', value: [2] }] }, reset: true },
    { name: 'equal filters', next: { ...same, columnFilters: [{ column: 'a', value: [1] }] }, reset: false },
    { name: 'pageIndex', next: { ...same, pageIndex: 3 }, reset: false },
    { name: 'pageSize', next: { ...same, pageSize: 5 }, reset: false },
  ])('$name gives $reset', ({ next, reset }) => {
    expect(isTableQueryReset(same, next)).toBe(reset);
  });

  it.each([
    { index: 5, length: 12, size: 10, expected: 1 },
    { index: 1, length: 0, size: 10, expected: 0 },
    { index: 0, length: 30, size: undefined, expected: 0 },
    { index: 2, length: 30, size: 10, expected: 2 },
    { index: -1, length: 30, size: 10, expected: 0 },
  ])('clampTablePageIndex($index, $length, $size) is $expected', ({ index, length, size, expected }) => {
    expect(clampTablePageIndex(index, length, size)).toBe(expected);
  });
});

describe('the query helpers', () => {
  const sorted = query({ sort: { column: 'a', direction: 'ascending' }, pageIndex: 2, pageSize: 10 });

  it('defaultTableQuery is the query nobody changed', () => {
    expect(defaultTableQuery).toEqual({
      sort: null,
      filterText: '',
      columnFilters: [],
      pageIndex: 0,
      pageSize: undefined,
    });
  });

  it.each([
    { value: '', empty: true },
    { value: null, empty: true },
    { value: undefined, empty: true },
    { value: [], empty: true },
    { value: 0, empty: false },
    { value: false, empty: false },
    { value: ' ', empty: false },
    { value: ['a'], empty: false },
  ])('isEmptyTableFilterValue($value) is $empty', ({ value, empty }) => {
    expect(isEmptyTableFilterValue(value)).toBe(empty);
  });

  it.each([
    { name: 'the same query', other: { ...sorted }, same: true },
    { name: 'equal filters', other: { ...sorted, columnFilters: [] }, same: true },
    { name: 'another page', other: { ...sorted, pageIndex: 3 }, same: false },
    { name: 'another size', other: { ...sorted, pageSize: 5 }, same: false },
    { name: 'another sort', other: { ...sorted, sort: null }, same: false },
    { name: 'another search', other: { ...sorted, filterText: 'x' }, same: false },
  ])('isSameTableQuery: $name gives $same', ({ other, same }) => {
    expect(isSameTableQuery(sorted, other)).toBe(same);
  });

  it.each([
    { name: 'a search resets the page', patch: { filterText: 'x' }, page: 0 },
    { name: 'a sort resets the page', patch: { sort: null }, page: 0 },
    { name: 'a search with a page keeps the page', patch: { filterText: 'x', pageIndex: 4 }, page: 4 },
    { name: 'a page change keeps the page', patch: { pageIndex: 3 }, page: 3 },
    { name: 'a size change keeps the page', patch: { pageSize: 5 }, page: 2 },
  ])('changeTableQuery: $name', ({ patch, page }) => {
    expect(changeTableQuery(sorted, patch).pageIndex).toBe(page);
  });

  it('changeTableQuery returns the old object when nothing changed', () => {
    expect(changeTableQuery(sorted, { filterText: '', pageIndex: 2 })).toBe(sorted);
    expect(changeTableQuery(sorted, {})).toBe(sorted);
  });

  it.each([
    { name: 'the search', next: { ...sorted, filterText: 'x' }, only: true },
    { name: 'the filters', next: { ...sorted, columnFilters: [{ column: 'a', value: 1 }] }, only: true },
    { name: 'the filters and the first page', next: { ...sorted, filterText: 'x', pageIndex: 0 }, only: true },
    { name: 'the filters and another page', next: { ...sorted, filterText: 'x', pageIndex: 5 }, only: false },
    { name: 'the sort', next: { ...sorted, sort: null }, only: false },
    { name: 'the size', next: { ...sorted, filterText: 'x', pageSize: 5 }, only: false },
    { name: 'the page only', next: { ...sorted, pageIndex: 0 }, only: false },
  ])('isTableFilterChange: $name gives $only', ({ next, only }) => {
    expect(isTableFilterChange(sorted, next)).toBe(only);
  });

  const status = { column: 'status', value: 'paid' };
  const total = { column: 'total', value: 5 };
  it.each([
    { name: 'adds a filter', filters: [status], args: ['total', 5], expected: [status, total] },
    {
      name: 'replaces the filter of the column',
      filters: [status, total],
      args: ['status', 'open'],
      expected: [total, { column: 'status', value: 'open' }],
    },
    { name: 'keeps the rule name', filters: [], args: ['total', 5, 'gt'], expected: [{ ...total, match: 'gt' }] },
    { name: 'removes on an empty value', filters: [status, total], args: ['status', ''], expected: [total] },
    { name: 'removes on an empty array', filters: [status], args: ['status', []], expected: [] },
    { name: 'keeps zero', filters: [], args: ['total', 0], expected: [{ column: 'total', value: 0 }] },
  ])('setTableColumnFilter $name', ({ filters, args, expected }) => {
    const [column, value, match] = args as [string, unknown, string | undefined];
    const before = [...filters];
    expect(setTableColumnFilter(filters, column, value, match)).toEqual(expected);
    expect(filters).toEqual(before);
  });
});
