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
}

/** Inputs of the part props and `transitionTable`. */
export interface TableState extends TableConfigMembers {
  /** The SSR-stable id of the root; the detail row ids derive from it. */
  readonly id: string;
  /** The sort value. @defaultValue null */
  readonly sort?: TableSort | null | undefined;
  /** The values of the expanded rows. @defaultValue [] */
  readonly expandedKeys?: readonly string[] | undefined;
}

/** What the author sets on one row. */
export interface TableRowInput {
  /** The row key; needed for expansion and given to `rowConfig`. */
  readonly value?: string | undefined;
  /** Whether the row is selected. @defaultValue false */
  readonly selected?: boolean | undefined;
  /** Disables the row; when not set, `rowConfig` decides. */
  readonly disabled?: boolean | undefined;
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
  readonly 'aria-description': string | undefined;
}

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

/** The names the author may give an expand trigger. */
export interface TableExpandTriggerName {
  /** The author's `aria-label`. */
  readonly label?: string | undefined;
  /** The author's `aria-labelledby`. */
  readonly labelledby?: string | undefined;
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
