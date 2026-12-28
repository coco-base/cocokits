import { compareValues } from '@cocokits/cdk/i18n';
import { dataAttr, toIdSegment } from '@cocokits/utils';
import { tableAnatomy } from './table.anatomy';
import type {
  TableClassProps,
  TableDetailRowProps,
  TableEvent,
  TableExpandMode,
  TableExpandTriggerInput,
  TableExpandTriggerProps,
  TableHeaderCellProps,
  TableLabels,
  TableResolvedRow,
  TableRowHeaderCellProps,
  TableRowInput,
  TableRowParity,
  TableRowProps,
  TableSort,
  TableSortIndicatorProps,
  TableSortOptions,
  TableSortRowsOptions,
  TableSortTriggerProps,
  TableState,
  TableStaticPart,
  TableTransition,
} from './table.types';

const { classes } = tableAnatomy;

/** The built-in texts of the Table. A config level may replace each one. */
export const defaultTableLabels: TableLabels = { expandTrigger: 'Toggle details' };

/** The development messages the adapters log, each once. */
export const tableMessages = {
  sortTriggerWithoutColumn:
    'CocoKits: a table sort trigger must be inside a header cell that has a `column`. It does nothing.',
  expandTriggerWithoutValue:
    'CocoKits: a table expand trigger must be inside a row that has a `value`. It does nothing.',
  tableWithoutName: 'CocoKits: a table has no name. Give it a caption, or `aria-label` or `aria-labelledby`.',
} as const;

/**
 * Computes the next sort value after a click on the trigger of a column. Pure.
 *
 * @param current - The current sort value.
 * @param column - The clicked column.
 * @param options - The start direction and whether the sort can be cleared.
 * @returns The start direction for another column, then the opposite one, then `null` (or the start direction again
 * when the sort cannot be cleared).
 */
export function nextTableSort(
  current: TableSort | null | undefined,
  column: string,
  options: TableSortOptions = {},
): TableSort | null {
  const start = options.start ?? 'ascending';
  if (current?.column !== column) return { column, direction: start };
  if (current.direction === start) return { column, direction: start === 'ascending' ? 'descending' : 'ascending' };
  return options.disableClear === true ? { column, direction: start } : null;
}

/**
 * Adds a value to the expanded values, or removes it when it is there. Pure: the input is never changed.
 *
 * @param keys - The expanded values.
 * @param value - The row value to toggle.
 * @param mode - With `'single'`, opening a value leaves it alone in the list. @defaultValue 'multiple'
 * @returns A new list; in `'multiple'` mode a new value goes to the end.
 */
export function toggleTableExpandedKey(
  keys: readonly string[],
  value: string,
  mode: TableExpandMode = 'multiple',
): readonly string[] {
  if (keys.includes(value)) return keys.filter((key) => key !== value);
  return mode === 'single' ? [value] : [...keys, value];
}

/**
 * Computes what the adapter does after an event. Pure.
 *
 * @param state - The table state.
 * @param event - The event an adapter sent.
 * @returns The new sort value or the new expanded values, to report with the reason `'user'`.
 */
export function transitionTable(state: TableState, event: TableEvent): TableTransition {
  if (event.type === 'SORT.CLICK') {
    return {
      sort: nextTableSort(state.sort, event.column, { start: state.sortStart, disableClear: state.sortDisableClear }),
    };
  }
  return { expandedKeys: toggleTableExpandedKey(state.expandedKeys ?? [], event.value, state.expandMode) };
}

/**
 * Derives the id of the detail row of a row.
 *
 * @param rootId - The id of the root, from the adapter's id generator.
 * @param value - The `value` of the row.
 * @returns `<rootId>-detail-<segment>`; the segment is safe in an id and distinct per value.
 */
export function tableDetailRowId(rootId: string, value: string): string {
  return `${rootId}-detail-${toIdSegment(value)}`;
}

/**
 * Combines the author's row props and `rowConfig`. Pure; `rowConfig` is called once per call.
 *
 * @param state - The table state.
 * @param row - What the author set on the row.
 * @returns The row facts, whether it is disabled, its tone and its description.
 */
export function resolveTableRow(state: TableState, row: TableRowInput): TableResolvedRow {
  const expanded = row.value !== undefined && (state.expandedKeys ?? []).includes(row.value);
  const facts = { value: row.value, selected: row.selected === true, expanded };
  const config = state.rowConfig?.(facts);
  return {
    ...facts,
    disabled: row.disabled ?? config?.disabled === true,
    tone: config?.tone,
    description: config?.description,
  };
}

/**
 * Computes the props of a part that has a class only. Pure.
 *
 * @param part - The part.
 * @returns The class of the part.
 */
export function getTablePartProps(part: TableStaticPart): TableClassProps {
  return { class: classes[part] };
}

/**
 * Computes the props of the row header cell. Pure.
 *
 * @returns The class and `scope="row"`.
 */
export function getTableRowHeaderCellProps(): TableRowHeaderCellProps {
  return { class: classes.rowHeaderCell, scope: 'row' };
}

function directionOf(state: TableState, column: string | undefined): TableSort['direction'] | undefined {
  return column !== undefined && state.sort?.column === column ? state.sort.direction : undefined;
}

/**
 * Computes the props of a header cell. Pure.
 *
 * @param state - The table state.
 * @param column - The `column` of the cell, if it has one.
 * @param scope - The `scope` the author set. @defaultValue 'col'
 * @returns The props; `aria-sort` is set only while the column is the sorted one.
 */
export function getTableHeaderCellProps(
  state: TableState,
  column: string | undefined,
  scope = 'col',
): TableHeaderCellProps {
  const direction = directionOf(state, column);
  return { class: classes.headerCell, scope, 'aria-sort': direction, 'data-sort-direction': direction };
}

/**
 * Computes the props of a sort trigger. Pure. The click handler sends nothing for a disabled trigger, a trigger
 * outside a header cell with a `column`, or a click that was already handled.
 *
 * @param state - The table state.
 * @param column - The `column` of the header cell around the trigger.
 * @param disabled - Whether the author disabled the trigger.
 * @param send - Receives the click event; pass it to {@link transitionTable}.
 * @returns The sort trigger props.
 */
export function getTableSortTriggerProps(
  state: TableState,
  column: string | undefined,
  disabled: boolean,
  send: (event: TableEvent) => void,
): TableSortTriggerProps {
  return {
    class: classes.sortTrigger,
    type: 'button',
    'data-sort-direction': directionOf(state, column),
    onClick: (event) => {
      if (event.defaultPrevented || disabled || column === undefined) return;
      send({ type: 'SORT.CLICK', column, event });
    },
  };
}

/**
 * Computes the props of the sort indicator. Pure.
 *
 * @param state - The table state.
 * @param column - The `column` of the header cell around the trigger.
 * @returns The sort indicator props.
 */
export function getTableSortIndicatorProps(state: TableState, column: string | undefined): TableSortIndicatorProps {
  return { class: classes.sortIndicator, 'aria-hidden': 'true', 'data-sort-direction': directionOf(state, column) };
}

function parityOf(index: number | undefined): TableRowParity | undefined {
  if (index === undefined) return undefined;
  return index % 2 === 0 ? 'even' : 'odd';
}

/**
 * Computes the props of a row. Pure. A row has no `aria-selected` and no `aria-expanded`: the table is not a grid.
 *
 * @param state - The table state.
 * @param row - What the author set on the row.
 * @returns The row props.
 */
export function getTableRowProps(state: TableState, row: TableRowInput): TableRowProps {
  const resolved = resolveTableRow(state, row);
  return {
    class: classes.row,
    'data-selected': dataAttr(resolved.selected),
    'data-expanded': dataAttr(resolved.expanded),
    'data-disabled': dataAttr(resolved.disabled),
    'data-parity': parityOf(row.index),
    'aria-description': resolved.description,
  };
}

function expandTriggerLabel(state: TableState, name: TableExpandTriggerInput): string | undefined {
  // An empty name counts as not given.
  if (name.label) return name.label;
  if (name.labelledby) return undefined;
  return state.labels?.expandTrigger ?? defaultTableLabels.expandTrigger;
}

/**
 * Computes the props of an expand trigger. Pure. The click handler sends nothing for a row without a `value`, a
 * disabled row or trigger, or a click that was already handled.
 *
 * @param state - The table state.
 * @param row - What the author set on the row around the trigger.
 * @param own - What the author set on the trigger.
 * @param send - Receives the click event; pass it to {@link transitionTable}.
 * @returns The expand trigger props.
 */
export function getTableExpandTriggerProps(
  state: TableState,
  row: TableRowInput,
  own: TableExpandTriggerInput,
  send: (event: TableEvent) => void,
): TableExpandTriggerProps {
  const { value, expanded, disabled: rowDisabled } = resolveTableRow(state, row);
  const disabled = rowDisabled || own.disabled === true;
  return {
    class: classes.expandTrigger,
    type: 'button',
    'aria-expanded': expanded ? 'true' : 'false',
    'aria-controls': value === undefined ? undefined : tableDetailRowId(state.id, value),
    'aria-label': expandTriggerLabel(state, own),
    disabled: disabled ? true : undefined,
    'data-expanded': dataAttr(expanded),
    'data-disabled': dataAttr(disabled),
    onClick: (event) => {
      if (event.defaultPrevented || disabled || value === undefined) return;
      send({ type: 'EXPAND.CLICK', value, event });
    },
  };
}

/**
 * Computes the props of a detail row. Pure. It stays in the DOM while collapsed, `hidden`.
 *
 * @param state - The table state.
 * @param value - The `value` of the row it belongs to.
 * @returns The detail row props.
 */
export function getTableDetailRowProps(state: TableState, value: string): TableDetailRowProps {
  const expanded = (state.expandedKeys ?? []).includes(value);
  return { class: classes.detailRow, id: tableDetailRowId(state.id, value), hidden: expanded ? undefined : true };
}

function isNil(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}

function readProperty(row: unknown, column: string): unknown {
  return (row as Readonly<Record<string, unknown>>)[column];
}

/**
 * Sorts rows by a sort value. Pure: returns a new array and never changes the input.
 *
 * `null` and `undefined` come last in both directions. Two numbers compare by value, two dates by time, everything
 * else as text with digits compared as numbers (`item 2` before `item 10`). Equal rows keep their order.
 *
 * @param rows - The rows.
 * @param sort - The sort value. With no sort value the rows keep their order.
 * @param options - Reads the value of a row, compares two values, and names the locale of the default comparison.
 * @returns The sorted copy.
 */
export function sortRows<Row>(
  rows: readonly Row[],
  sort: TableSort | null | undefined,
  options: TableSortRowsOptions<Row> = {},
): Row[] {
  if (!sort) return [...rows];
  const { getValue = readProperty, compare = compareValues, locale = 'en-US' } = options;
  const sign = sort.direction === 'ascending' ? 1 : -1;
  const keyed = rows.map((row, index) => ({ row, index, value: getValue(row, sort.column) }));
  keyed.sort((a, b) => {
    if (isNil(a.value) || isNil(b.value)) {
      if (isNil(a.value) && isNil(b.value)) return a.index - b.index;
      return isNil(a.value) ? 1 : -1;
    }
    return sign * compare(a.value, b.value, locale) || a.index - b.index;
  });
  return keyed.map((entry) => entry.row);
}
