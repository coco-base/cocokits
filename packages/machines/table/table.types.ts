import type { ItemConfig } from '@cocokits/shared';

/**
 * The direction a column is sorted in.
 *
 * @cckValue ascending - From the lowest to the highest value.
 * @cckValue descending - From the highest to the lowest value.
 */
export type TableSortDirection = 'ascending' | 'descending';

/**
 * Why the sort or the expanded values changed.
 *
 * @cckValue user - The user clicked a sort trigger or an expand trigger.
 */
export type TableChangeReason = 'user';

/** The sort value: the column and its direction. The Table never sorts rows itself; the app does. */
export interface TableSort {
  /** The `column` of the sorted header cell. */
  readonly column: string;
  /** The sort direction. */
  readonly direction: TableSortDirection;
}

/**
 * How many rows may be open at once.
 *
 * @cckValue single - Opening a row closes the others.
 * @cckValue multiple - Rows open and close on their own.
 */
export type TableExpandMode = 'single' | 'multiple';

/** The built-in texts of the Table. */
export interface TableLabels {
  /** The name of an expand trigger that has no `aria-label` of its own. @defaultValue 'Toggle details' */
  readonly expandTrigger: string;
}

/** What `rowConfig` receives for each row. */
export interface TableRowState {
  /** The `value` of the row; `undefined` when it has none. */
  readonly value: string | undefined;
  /** Whether the row is `selected`. */
  readonly selected: boolean;
  /** Whether the `value` of the row is in the expanded values. */
  readonly expanded: boolean;
}

/** What `rowConfig` returns for a row. */
export interface TableRowConfig extends ItemConfig {
  /** Disables the row while its own `disabled` is not set. */
  readonly disabled?: boolean | undefined;
}

/** The config members of the Table every framework shares (the machine states of the three config levels). */
export interface TableConfigMembers {
  /** The direction a column starts with. @defaultValue 'ascending' */
  readonly sortStart?: TableSortDirection | undefined;
  /** Whether the third click keeps the column sorted instead of clearing the sort. @defaultValue false */
  readonly sortDisableClear?: boolean | undefined;
  /** The built-in texts. */
  readonly labels?: Partial<TableLabels> | undefined;
  /** Returns the tone, disabled state and description of a row. */
  readonly rowConfig?: ((row: TableRowState) => TableRowConfig) | undefined;
  /** Named filter rules every data source of the app may use by name. Read by the data source only. */
  readonly matchers?: Readonly<Record<string, TableMatcher<unknown>>> | undefined;
  /** Named comparators every column may use by name. Read by the data source only. */
  readonly comparators?: Readonly<Record<string, TableComparator>> | undefined;
}

/** Inputs of the part props and `transitionTable`. */
export interface TableState extends TableConfigMembers {
  /** The SSR-stable id of the root; the detail row ids derive from it. */
  readonly id: string;
  /** The sort value. @defaultValue null */
  readonly sort?: TableSort | null | undefined;
  /** The values of the expanded rows. @defaultValue [] */
  readonly expandedKeys?: readonly string[] | undefined;
  /** Whether opening a row closes the others. @defaultValue 'multiple' */
  readonly expandMode?: TableExpandMode | undefined;
}

/** What the author sets on one row. */
export interface TableRowInput {
  /** The row key; needed for expansion and given to `rowConfig`. */
  readonly value?: string | undefined;
  /** Whether the row is selected. @defaultValue false */
  readonly selected?: boolean | undefined;
  /** Disables the row; when not set, `rowConfig` decides. */
  readonly disabled?: boolean | undefined;
  /** The position of the row in the rendered page, from the loop. Sets `data-parity`; it is never an attribute. */
  readonly index?: number | undefined;
}

/** A row after the author's props and `rowConfig` are combined. */
export interface TableResolvedRow extends TableRowState {
  /** Whether the row is disabled. */
  readonly disabled: boolean;
  /** The theme `color` value `rowConfig` gave, or `undefined`. */
  readonly tone: string | undefined;
  /** The description `rowConfig` gave, or `undefined`. */
  readonly description: string | undefined;
}

/** The events the adapters send. */
export type TableEvent =
  | {
      /** A click on an enabled sort trigger of a header cell with a `column`. */
      readonly type: 'SORT.CLICK';
      readonly column: string;
      readonly event: Event;
    }
  | {
      /** A click on an enabled expand trigger of a row with a `value`. */
      readonly type: 'EXPAND.CLICK';
      readonly value: string;
      readonly event: Event;
    };

/** What the adapter does after an event. A missing key means no change. */
export interface TableTransition {
  /** Report this sort value (`null` clears it) with the reason `'user'`. */
  readonly sort?: TableSort | null;
  /** Report these expanded values with the reason `'user'`. */
  readonly expandedKeys?: readonly string[];
}

/** The parts that have a class and nothing else. */
export type TableStaticPart =
  | 'container'
  | 'root'
  | 'caption'
  | 'header'
  | 'headerRow'
  | 'body'
  | 'cell'
  | 'detailCell'
  | 'emptyRow'
  | 'emptyCell'
  | 'footer'
  | 'footerRow'
  | 'footerCell';

/** Props of a part that has a class only. */
export interface TableClassProps {
  readonly class: string;
}

/** Props of the row header cell. */
export interface TableRowHeaderCellProps extends TableClassProps {
  readonly scope: 'row';
}

/** Props of a header cell. */
export interface TableHeaderCellProps extends TableClassProps {
  readonly scope: string;
  readonly 'aria-sort': TableSortDirection | undefined;
  readonly 'data-sort-direction': TableSortDirection | undefined;
}

/** Props of the sort trigger. */
export interface TableSortTriggerProps extends TableClassProps {
  readonly type: 'button';
  readonly 'data-sort-direction': TableSortDirection | undefined;
  readonly onClick: (event: Event) => void;
}

/** Props of the sort indicator. */
export interface TableSortIndicatorProps extends TableClassProps {
  readonly 'aria-hidden': 'true';
  readonly 'data-sort-direction': TableSortDirection | undefined;
}

/** Props of a row. */
export interface TableRowProps extends TableClassProps {
  readonly 'data-selected': '' | undefined;
  readonly 'data-expanded': '' | undefined;
  readonly 'data-disabled': '' | undefined;
  readonly 'data-parity': TableRowParity | undefined;
  readonly 'aria-description': string | undefined;
}

/**
 * Whether a row stands at an even or an odd position of the page.
 *
 * @cckValue even - The `index` is 0, 2, 4 and so on.
 * @cckValue odd - The `index` is 1, 3, 5 and so on.
 */
export type TableRowParity = 'even' | 'odd';

/** Props of the expand trigger. */
export interface TableExpandTriggerProps extends TableClassProps {
  readonly type: 'button';
  readonly 'aria-expanded': 'true' | 'false';
  readonly 'aria-controls': string | undefined;
  readonly 'aria-label': string | undefined;
  readonly disabled: true | undefined;
  readonly 'data-expanded': '' | undefined;
  readonly 'data-disabled': '' | undefined;
  readonly onClick: (event: Event) => void;
}

/** Props of the detail row. */
export interface TableDetailRowProps extends TableClassProps {
  readonly id: string;
  readonly hidden: true | undefined;
}

/** What the author sets on an expand trigger. */
export interface TableExpandTriggerInput {
  /** The author's `aria-label`. */
  readonly label?: string | undefined;
  /** The author's `aria-labelledby`. */
  readonly labelledby?: string | undefined;
  /** The author's `disabled`. It turns off this trigger only; the trigger of a disabled row is always disabled. */
  readonly disabled?: boolean | undefined;
}

/** Options of {@link nextTableSort}. */
export interface TableSortOptions {
  /** @defaultValue 'ascending' */
  readonly start?: TableSortDirection | undefined;
  /** @defaultValue false */
  readonly disableClear?: boolean | undefined;
}

/** Compares a row and a column to the value the sort reads. */
export type TableSortValueGetter<Row> = (row: Row, column: string) => unknown;

/** Options of {@link sortRows}. */
export interface TableSortRowsOptions<Row> {
  /**
   * Reads the value of a row for a column. It gets the row and the column name, and returns the value.
   *
   * @defaultValue reads the property named by the column
   */
  readonly getValue?: TableSortValueGetter<Row> | undefined;
  /** Orders two values ascending; the direction is applied after it. @defaultValue compareValues */
  readonly compare?: TableComparator | undefined;
  /** The locale of the default comparison. @defaultValue 'en-US' */
  readonly locale?: string | undefined;
}

/** Orders two values ascending in a locale: negative when `a` comes first, positive when `b` does. */
export type TableComparator = (a: unknown, b: unknown, locale: string) => number;

/** A filter rule: whether the value of a row passes the filter value. */
export type TableMatcher<Row> = (value: unknown, filterValue: unknown, row: Row, locale: string) => boolean;

/** One column filter. */
export interface TableColumnFilter {
  /** The column the filter reads. */
  readonly column: string;
  /** The filter value. An empty one (`''`, `null`, `undefined`, `[]`) is skipped. */
  readonly value: unknown;
  /** The name of the rule. @defaultValue the column's `match`, else `contains` for a string, `in` for an array, `equals` */
  readonly match?: string | undefined;
}

/** What the user asked of the rows. Every field is JSON, so a query can be saved and restored. */
export interface TableQuery {
  /** The sort value. `null` means no column is sorted. */
  readonly sort: TableSort | null;
  /** The search text. */
  readonly filterText: string;
  /** The column filters; a row must pass every one. */
  readonly columnFilters: readonly TableColumnFilter[];
  /** The zero-based page. */
  readonly pageIndex: number;
  /** Rows per page; `undefined` shows every row. */
  readonly pageSize: number | undefined;
}

/** What one column adds to sorting, filtering and search. */
export interface TableColumnOptions<Row> {
  /**
   * Reads the value of a row for this column. It gets the row and returns the value of this column.
   *
   * @defaultValue the property named by the column
   */
  readonly getValue?: ((row: Row) => unknown) | undefined;
  /** Orders this column: a function, or the name of a comparator. @defaultValue compareValues */
  readonly compare?: TableComparator | string | undefined;
  /** The default rule name of a filter on this column. */
  readonly match?: string | undefined;
  /** Whether the search reads this column. @defaultValue true */
  readonly searchable?: boolean | undefined;
}

/** Options of {@link queryTableRows} and {@link filterTableRows}. */
export interface TableQueryOptions<Row> {
  /** The locale of the text rules and the sort. */
  readonly locale: string;
  /** Per column id: the value reader, comparator, rule and search switch. */
  readonly columns?: Readonly<Record<string, TableColumnOptions<Row>>> | undefined;
  /** Named filter rules; they win over the built-in ones of the same name. */
  readonly matchers?: Readonly<Record<string, TableMatcher<Row>>> | undefined;
  /** Named comparators for `compare` of a column. */
  readonly comparators?: Readonly<Record<string, TableComparator>> | undefined;
  /** Replaces the built-in search. It gets a row and the trimmed search text, and returns `true` to keep the row. */
  readonly filterPredicate?: ((row: Row, filterText: string) => boolean) | undefined;
}

/** The result of {@link queryTableRows}. */
export interface TableQueryResult<Row> {
  /** The rows of the page. */
  readonly rows: readonly Row[];
  /** Every row that passes the filters, sorted, before paging. */
  readonly filteredRows: readonly Row[];
  /** The count of `filteredRows`. */
  readonly length: number;
}

/** What a server answers for one query. */
export interface TableDataPage<Row> {
  /** The rows of the page. */
  readonly rows: readonly Row[];
  /** The count of all rows that pass the filters. */
  readonly length: number;
}

/** What a data source gives `load`. */
export interface TableDataRequest {
  /** What the user asked of the rows. */
  readonly query: TableQuery;
  /** Aborts when a newer call replaces this one. */
  readonly signal: AbortSignal;
}

/** One column of the CSV text. Give `column` or `getValue`. */
export interface TableCsvColumn<Row> {
  /** The text of the header line. */
  readonly header: string;
  /** The property the value is read from. */
  readonly column?: string | undefined;
  /**
   * Reads the value of a row. It gets the row and returns the value of this column.
   *
   * @defaultValue the property named by `column`
   */
  readonly getValue?: ((row: Row) => unknown) | undefined;
}

/** Options of {@link toTableCsv}. */
export interface TableCsvOptions {
  /** Whether the text starts with the header line. @defaultValue true */
  readonly header?: boolean | undefined;
  /** The field separator. @defaultValue ',' */
  readonly separator?: string | undefined;
}
