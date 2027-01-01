import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { ReasonChangeEvent } from '@cocokits/shared';
import type {
  TableChangeReason,
  TableExpandMode,
  TableLabels,
  TableRowConfig,
  TableRowState,
  TableSort,
  TableSortDirection,
} from '@cocokits/machines/table';
import type { RenderProp } from '../internal/render-element';

export type {
  TableChangeReason,
  TableExpandMode,
  TableLabels,
  TableRowConfig,
  TableRowState,
  TableSort,
  TableSortDirection,
};

/** What `onSortChange` and `onExpandedKeysChange` receive besides the value: the `reason` and the `event`. */
export type TableChangeDetails = ReasonChangeEvent<TableChangeReason>;

/** The state of the Container that the function form of `render` receives. The Container has no state. */
export type TableContainerState = Readonly<Record<string, never>>;

/** The state of the Sort trigger that the function form of `render` receives. */
export interface TableSortTriggerState {
  /** The direction of the column while it is the sorted one, else `undefined`. */
  readonly direction: TableSortDirection | undefined;
  /** Whether the trigger is disabled. */
  readonly disabled: boolean;
}

/** The state of the Expand trigger that the function form of `render` receives. */
export interface TableExpandTriggerState {
  /** Whether the row of the trigger is expanded. */
  readonly expanded: boolean;
  /** Whether the trigger is disabled, by itself or by its row. */
  readonly disabled: boolean;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface TableRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-sort-direction` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** Props of the {@link TableRoot}. Native `table` props pass through. */
export interface TableRootProps extends Omit<ComponentPropsWithRef<'table'>, 'color'> {
  /**
   * The parts of the table: a `Table.Caption`, a `Table.Header`, one or more `Table.Body` and a `Table.Footer`. When
   * not set, the table is empty.
   *
   * @example
   * <Table.Root aria-label="Orders">
   *   <Table.Header>...</Table.Header>
   *   <Table.Body>...</Table.Body>
   * </Table.Root>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The sorted column and its direction, or `null` when no column is sorted. Setting it makes the sort controlled,
   * also with `null`.
   *
   * If you do not update it after `onSortChange`, the change still shows. The table never sorts rows itself.
   *
   * When not set, the table keeps its own sort, which starts as `defaultSort`.
   *
   * @cckSemantic table.sort
   * @cckParity The controlled value.
   * @cckDefaultDiffers When not set, the table keeps its own value, which starts as `defaultSort`.
   */
  readonly sort?: TableSort | null | undefined;
  /**
   * The start sort of a table that you do not control with `sort`. Pass it to render a sorted column on the server.
   * `null` starts with no sorted column.
   *
   * @defaultValue null
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultSort?: TableSort | null | undefined;
  /**
   * Called after the user clicks a sort trigger. It receives the new sort, `null` when the sort was cleared, and a
   * details object with the `reason` and the `event`.
   *
   * It is never called when you change `sort` yourself.
   *
   * @example
   * const [sort, setSort] = useState<TableSort | null>(null);
   * <Table.Root sort={sort} onSortChange={(next) => setSort(next)}>...</Table.Root>
   * @cckSemantic table.sortChange
   * @cckParity Not available in every framework.
   */
  readonly onSortChange?: ((sort: TableSort | null, details: TableChangeDetails) => void) | undefined;
  /**
   * The direction a column starts with when you sort it. The next click sorts the other way. When not set, the
   * config applies, then `'ascending'`.
   *
   * @defaultValue 'ascending'
   * @cckSemantic table.sortStart
   */
  readonly sortStart?: TableSortDirection | undefined;
  /**
   * Whether the third click on a column keeps it sorted, in its start direction, instead of clearing the sort. When
   * not set, the config applies, then `false`.
   *
   * @defaultValue false
   * @cckSemantic table.sortDisableClear
   */
  readonly sortDisableClear?: boolean | undefined;
  /**
   * The `value` of every expanded row. Setting it makes the expansion controlled. If you do not update it after
   * `onExpandedKeysChange`, the change still shows.
   *
   * When not set, the table keeps its own list, which starts as `defaultExpandedKeys`.
   *
   * @cckSemantic table.expandedKeys
   * @cckParity The controlled value.
   * @cckDefaultDiffers When not set, the table keeps its own value, which starts as `defaultExpandedKeys`.
   */
  readonly expandedKeys?: readonly string[] | undefined;
  /**
   * The start list of a table that you do not control with `expandedKeys`. Pass it to render open detail rows on the
   * server.
   *
   * @defaultValue []
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultExpandedKeys?: readonly string[] | undefined;
  /**
   * Called after the user clicks an expand trigger. It receives the new list of expanded values and a details object
   * with the `reason` and the `event`.
   *
   * It is never called when you change `expandedKeys` yourself.
   *
   * @example
   * const [keys, setKeys] = useState<readonly string[]>([]);
   * <Table.Root expandedKeys={keys} onExpandedKeysChange={(next) => setKeys(next)}>...</Table.Root>
   * @cckSemantic table.expandedKeysChange
   * @cckParity Not available in every framework.
   */
  readonly onExpandedKeysChange?: ((expandedKeys: readonly string[], details: TableChangeDetails) => void) | undefined;
  /**
   * Whether opening a row closes the others. With `'single'` one row is open at a time.
   *
   * @remarks A list you set with `expandedKeys` is shown as given.
   * @defaultValue 'multiple'
   * @cckSemantic table.expandMode
   */
  readonly expandMode?: TableExpandMode | undefined;
  /**
   * A function that gives each row a tone, a disabled state and a description. It receives the `value`, `selected`
   * and `expanded` facts of the row.
   *
   * @remarks The tone is the value of the `color` option of your theme. The description becomes `aria-description`
   * of the row. A `disabled` on the row wins over it.
   *
   * When not set, no row gets a tone, a description or a disabled state from the function.
   * @example
   * <Table.Root rowConfig={(row) => ({ tone: row.selected ? 'success' : undefined })}>...</Table.Root>
   * @cckSemantic table.rowConfig
   */
  readonly rowConfig?: ((row: TableRowState) => TableRowConfig) | undefined;
  /**
   * The texts the table writes itself. A text you leave out keeps its default from the config.
   *
   * When not set, the texts of the config apply, then the English defaults.
   *
   * @cckSemantic table.labels
   */
  readonly labels?: Partial<TableLabels> | undefined;
}

/** Props of the {@link TableContainer}. Native `div` props pass through. */
export interface TableContainerProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The table inside the box: a `Table.Root`. When not set, the box is empty.
   *
   * @example
   * <Table.Container>
   *   <Table.Root aria-label="Orders">...</Table.Root>
   * </Table.Container>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<TableRenderProps, TableContainerState> | undefined;
}

/** Props of the {@link TableHeaderCell}. Native `th` props pass through. */
export interface TableHeaderCellProps extends Omit<ComponentPropsWithRef<'th'>, 'color'> {
  /**
   * The text of the header, or a `Table.SortTrigger` that holds it. When not set, the cell is empty.
   *
   * @example
   * <Table.HeaderCell column="total"><Table.SortTrigger>Total</Table.SortTrigger></Table.HeaderCell>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The id of the column: the value a sort names. Needed only for a sortable column. When not set, a sort trigger
   * inside the cell does nothing.
   *
   * @cckSemantic table.headerCell.column
   */
  readonly column?: string | undefined;
}

/** Props of the {@link TableSortTrigger}. Native button props pass through. */
export interface TableSortTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'value'> {
  /**
   * The header text, which is also the accessible name. The sort indicator is added after it. When not set, the
   * trigger has no name, so you must give it an `aria-label`.
   *
   * @example
   * <Table.SortTrigger>Total</Table.SortTrigger>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part.
   *
   * The function must pass all props on, `ref` included, to one element. It must render a `<button>`. When not set,
   * the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<TableRenderProps, TableSortTriggerState> | undefined;
}

/** Props of the {@link TableRow}. Native `tr` props pass through. */
export interface TableRowProps extends Omit<ComponentPropsWithRef<'tr'>, 'color'> {
  /**
   * The cells of the row. When not set, the row is empty.
   *
   * @example
   * <Table.Row value="order-1042">
   *   <Table.Cell>$20</Table.Cell>
   * </Table.Row>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The key of the row in the expanded values. Needed for expansion; it is also given to `rowConfig`. When not set,
   * an expand trigger in the row does nothing.
   *
   * @cckSemantic table.row.value
   */
  readonly value?: string | undefined;
  /**
   * Whether the row is selected. The table only shows it; your app keeps the selection, for example with a checkbox
   * in each row.
   *
   * @defaultValue false
   * @cckSemantic table.row.selected
   */
  readonly selected?: boolean | undefined;
  /**
   * Whether the row is disabled. It disables the expand trigger of the row. When not set, `rowConfig` decides.
   *
   * @cckSemantic table.row.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * The position of the row in the rendered page, from your loop. The row gets `data-parity` (`even` or `odd`),
   * which a striped theme paints.
   *
   * @remarks It is never an attribute. When not set, the row has no `data-parity`.
   * @cckSemantic table.row.index
   */
  readonly index?: number | undefined;
}

/** Props of the {@link TableExpandTrigger}. Native button props pass through. */
export interface TableExpandTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'value'> {
  /**
   * The content of the trigger. When not set, the trigger shows the icon of the theme, else a default chevron.
   *
   * @example
   * <Table.ExpandTrigger>Details</Table.ExpandTrigger>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part.
   *
   * The function must pass all props on, `ref` included, to one element. It must render a `<button>`. When not set,
   * the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<TableRenderProps, TableExpandTriggerState> | undefined;
}

/** Props of the {@link TableDetailRow}. Native `tr` props pass through. */
export interface TableDetailRowProps extends Omit<ComponentPropsWithRef<'tr'>, 'color' | 'id'> {
  /**
   * The detail cell of the row. When not set, the row is empty.
   *
   * @example
   * <Table.DetailRow value="order-1042">
   *   <Table.DetailCell colSpan={3}>Shipped on Monday.</Table.DetailCell>
   * </Table.DetailRow>
   * @cckSemantic table.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The `value` of the row this detail row belongs to. The detail row is hidden until that value is expanded.
   *
   * @cckSemantic table.detailRow.value
   */
  readonly value: string;
}

/** A Table part: a function component with its `displayName`. */
export interface TablePart<P> {
  (props: P): ReactElement;
  displayName: string;
}
