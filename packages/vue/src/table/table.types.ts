import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type {
  TableChangeReason,
  TableExpandMode,
  TableLabels,
  TableRowConfig,
  TableRowState,
  TableSort,
  TableSortDirection,
} from '@cocokits/machines/table';

export type {
  TableChangeReason,
  TableExpandMode,
  TableLabels,
  TableRowConfig,
  TableRowState,
  TableSort,
  TableSortDirection,
};

/**
 * The part of a table that renders one native element with its class and nothing to set. Native attributes fall
 * through to the element.
 */
type NoProps = object;

/**
 * The shared `as` and `asChild` props of the parts whose element the author may replace.
 *
 * @internal
 */
export interface ElementChoice {
  /**
   * The tag or component to render. The part keeps its state. It is ignored with `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The table: a native `<table>` that holds the sort and the expanded rows. It gives them to its parts and never
 * sorts, filters or pages your rows. Native `table` attributes fall through to the element.
 *
 * Name the table with a `TableCaption`, an `aria-label` or an `aria-labelledby`. In development, a table without a
 * name logs a warning.
 *
 * Bind the sort with `v-model:sort` and the expanded rows with `v-model:expandedKeys`, or set `defaultSort` and
 * `defaultExpandedKeys` and let the table keep them.
 *
 * @example
 * <TableContainer>
 *   <TableRoot v-model:sort="sort">
 *     <TableCaption>Orders. A header with a button sorts the column.</TableCaption>
 *     <TableHeader>
 *       <TableHeaderRow>
 *         <TableHeaderCell column="total"><TableSortTrigger>Total</TableSortTrigger></TableHeaderCell>
 *         <TableHeaderCell>Details</TableHeaderCell>
 *       </TableHeaderRow>
 *     </TableHeader>
 *     <TableBody>
 *       <TableRow value="1042">
 *         <TableRowHeaderCell>1042</TableRowHeaderCell>
 *         <TableCell><TableExpandTrigger /></TableCell>
 *       </TableRow>
 *       <TableDetailRow value="1042"><TableDetailCell :colspan="2">Two items.</TableDetailCell></TableDetailRow>
 *       <TableEmptyRow><TableEmptyCell :colspan="2">No more orders.</TableEmptyCell></TableEmptyRow>
 *     </TableBody>
 *     <TableFooter>
 *       <TableFooterRow><TableFooterCell :colspan="2">1 order</TableFooterCell></TableFooterRow>
 *     </TableFooter>
 *   </TableRoot>
 * </TableContainer>
 *
 * @cckPart root
 */
export interface TableRootProps {
  /**
   * The sorted column and its direction, or `null` when no column is sorted. Bound with `v-model:sort`. Binding it
   * makes the sort controlled, also with `null`.
   *
   * When not set, the table keeps its own sort, which starts as `defaultSort`. If you listen for changes and do not
   * accept one, the change still shows. The table never sorts rows itself.
   *
   * @cckSemantic table.sort
   * @cckParity Bound with `v-model:sort`.
   * @cckDefaultDiffers When not set, the table keeps its own value, which starts as `defaultSort`.
   */
  readonly sort?: TableSort | null | undefined;
  /**
   * The modifiers of `v-model:sort`. The framework fills it. The component declares it so the modifiers do not
   * reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly sortModifiers?: Record<string, true> | undefined;
  /**
   * The start sort of a table whose `sort` is not bound. It is read once, when the table is created. Pass it to
   * render a sorted column on the server.
   *
   * @remarks `null` starts with no sorted column.
   * @defaultValue null
   * @cckSemantic none
   * @cckParity The value the component starts with.
   */
  readonly defaultSort?: TableSort | null | undefined;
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
   * The `value` of every expanded row. Bound with `v-model:expandedKeys`. Binding it makes the expansion
   * controlled.
   *
   * When not set, the table keeps its own list, which starts as `defaultExpandedKeys`. If you listen for changes
   * and do not accept one, the change still shows.
   *
   * @cckSemantic table.expandedKeys
   * @cckParity Bound with `v-model:expandedKeys`.
   * @cckDefaultDiffers When not set, the table keeps its own value, which starts as `defaultExpandedKeys`.
   */
  readonly expandedKeys?: readonly string[] | undefined;
  /**
   * The modifiers of `v-model:expandedKeys`. The framework fills it. The component declares it so the modifiers do
   * not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly expandedKeysModifiers?: Record<string, true> | undefined;
  /**
   * The start list of a table whose `expandedKeys` is not bound. It is read once, when the table is created. Pass
   * it to render open detail rows on the server.
   *
   * @defaultValue []
   * @cckSemantic none
   * @cckParity The value the component starts with.
   */
  readonly defaultExpandedKeys?: readonly string[] | undefined;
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
   * <TableRoot :row-config="(row) => ({ tone: row.selected ? 'success' : undefined })">...</TableRoot>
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

/** The events of the TableRoot. */
export interface TableRootEmits {
  /**
   * Emits the new sort for `v-model:sort` when the user clicks a sort trigger. It is `null` when the sort was
   * cleared.
   *
   * @remarks A value written by the parent emits nothing. The event carries no reason.
   * @example
   * <TableRoot :sort="sort" @update:sort="(next) => (sort = next)">...</TableRoot>
   *
   * @cckSemantic table.sortChange
   * @cckParity The `update:sort` event is the only change event; it carries no reason.
   */
  'update:sort': [sort: TableSort | null];
  /**
   * Emits the new list of expanded values for `v-model:expandedKeys` when the user clicks an expand trigger. A value
   * written by the parent emits nothing. The event carries no reason.
   *
   * @example
   * <TableRoot :expanded-keys="keys" @update:expanded-keys="(next) => (keys = next)">...</TableRoot>
   *
   * @cckSemantic table.expandedKeysChange
   * @cckParity The `update:expandedKeys` event is the only change event; it carries no reason.
   */
  'update:expandedKeys': [expandedKeys: readonly string[]];
}

/**
 * The optional box around a `TableRoot`. It renders a `<div>`. A theme draws the border and the scroll area on it.
 *
 * To make a box that scrolls reachable by keyboard, give it `tabindex="0"`, `role="region"` and a name.
 *
 * @example
 * <TableContainer>
 *   <TableRoot aria-label="Orders">...</TableRoot>
 * </TableContainer>
 *
 * @cckPart container
 */
export type TableContainerProps = ElementChoice;

/**
 * The name of the table, as text. It renders a `<caption>`.
 *
 * @example
 * <TableCaption>Orders</TableCaption>
 *
 * @cckPart caption
 */
export type TableCaptionProps = NoProps;

/**
 * The header rows: one or more `TableHeaderRow`. It renders a `<thead>`.
 *
 * @example
 * <TableHeader><TableHeaderRow>...</TableHeaderRow></TableHeader>
 *
 * @cckPart header
 */
export type TableHeaderProps = NoProps;

/**
 * A row of the header. It renders a `<tr>`. Several are allowed, for grouped headers with `colspan`.
 *
 * @example
 * <TableHeaderRow><TableHeaderCell>Name</TableHeaderCell></TableHeaderRow>
 *
 * @cckPart headerRow
 */
export type TableHeaderRowProps = NoProps;

/**
 * A header cell. It renders a `<th scope="col">`, or the `scope` you set. With a `column`, its `aria-sort` and
 * `data-sort-direction` show the sort while the column is the sorted one.
 *
 * @example
 * <TableHeaderCell column="total"><TableSortTrigger>Total</TableSortTrigger></TableHeaderCell>
 *
 * @cckPart headerCell
 */
export interface TableHeaderCellProps {
  /**
   * The id of the column: the value a sort names. Needed only for a sortable column. When not set, a sort trigger
   * inside the cell does nothing.
   *
   * @cckSemantic table.headerCell.column
   */
  readonly column?: string | undefined;
  /**
   * The `scope` of the cell. When not set, it is `col`.
   *
   * @cckSemantic none
   * @cckParity The native attribute.
   * @defaultValue 'col'
   */
  readonly scope?: string | undefined;
}

/**
 * The button in a header cell that sorts its column. It renders a `<button type="button">`; its text is the header
 * text and it ends with the sort indicator. A click gives `v-model:sort` of the root the next sort value.
 *
 * @remarks The native `disabled` attribute stops it. It does nothing outside a header cell with a `column`. To render another component, use `as` or `asChild`. It
 * must render a `<button>`.
 *
 * The last child of the trigger is the indicator, a `<span aria-hidden="true">` that holds an icon drawn with
 * `SvgIcon`. It is the icon the theme names in `components.table.icons`, else the default `chevron-down`.
 *
 * @example
 * <TableHeaderCell column="total"><TableSortTrigger>Total</TableSortTrigger></TableHeaderCell>
 *
 * @cckPart sortTrigger
 */
export type TableSortTriggerProps = ElementChoice;

/**
 * The rows of the body: `TableRow`, `TableDetailRow` and `TableEmptyRow`. It renders a `<tbody>`. Several are
 * allowed.
 *
 * @example
 * <TableBody><TableRow>...</TableRow></TableBody>
 *
 * @cckPart body
 */
export type TableBodyProps = NoProps;

/**
 * A row of the body. It renders a `<tr>`. Its `data-selected`, `data-expanded` and `data-disabled` show its facts,
 * and `aria-description` shows the description of `rowConfig`, unless you set your own.
 *
 * The `value` is the key of the row in the expanded values, and it is given to `rowConfig`. The row has no
 * `aria-selected`: your app keeps the selection, for example with a checkbox in each row.
 *
 * @example
 * <TableRow value="order-1042" selected>
 *   <TableRowHeaderCell>Order 1042</TableRowHeaderCell>
 *   <TableCell>$20</TableCell>
 * </TableRow>
 *
 * @cckPart row
 */
export interface TableRowProps {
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

/**
 * The cell that names its row. It renders a `<th scope="row">`.
 *
 * @example
 * <TableRowHeaderCell>Order 1042</TableRowHeaderCell>
 *
 * @cckPart rowHeaderCell
 */
export type TableRowHeaderCellProps = NoProps;

/**
 * A cell of a row. It renders a `<td>`.
 *
 * @example
 * <TableCell>$20</TableCell>
 *
 * @cckPart cell
 */
export type TableCellProps = NoProps;

/**
 * The button in a row that shows or hides its detail row. It renders a `<button type="button">` with
 * `aria-expanded` and `aria-controls`, and the native `disabled` while its row is disabled or you write `disabled`
 * on it.
 *
 * Its name is your `aria-label`, else `labels.expandTrigger` (`'Toggle details'`), and none when you give an
 * `aria-labelledby`. It does nothing in a row without a `value`.
 *
 * It shows its content, else the icon the theme names in `components.table.icons`, else a default chevron. To render
 * another component, use `as` or `asChild`. It must render a `<button>`.
 *
 * @example
 * <TableRow value="order-1042"><TableCell><TableExpandTrigger /></TableCell></TableRow>
 *
 * @cckPart expandTrigger
 */
export type TableExpandTriggerProps = ElementChoice;

/**
 * The row that holds the details of the row with the same `value`. It renders a `<tr>` with an id, and the native
 * `hidden` while the row is collapsed. Its content stays rendered while hidden.
 *
 * @example
 * <TableDetailRow value="order-1042"><TableDetailCell colspan="3">Items</TableDetailCell></TableDetailRow>
 *
 * @cckPart detailRow
 */
export interface TableDetailRowProps {
  /**
   * The `value` of the row it belongs to.
   *
   * @cckSemantic table.detailRow.value
   */
  readonly value: string;
}

/**
 * The cell of a detail row. It renders a `<td>`; set its `colspan`.
 *
 * @example
 * <TableDetailCell colspan="3">Items</TableDetailCell>
 *
 * @cckPart detailCell
 */
export type TableDetailCellProps = NoProps;

/**
 * The row to show when there are no rows. It renders a `<tr>` that you render with `v-if`.
 *
 * @example
 * <TableEmptyRow><TableEmptyCell colspan="3">No orders</TableEmptyCell></TableEmptyRow>
 *
 * @cckPart emptyRow
 */
export type TableEmptyRowProps = NoProps;

/**
 * The cell of the empty row. It renders a `<td>`; set its `colspan`.
 *
 * @example
 * <TableEmptyCell colspan="3">No orders</TableEmptyCell>
 *
 * @cckPart emptyCell
 */
export type TableEmptyCellProps = NoProps;

/**
 * The footer rows: one or more `TableFooterRow`. It renders a `<tfoot>`.
 *
 * @example
 * <TableFooter><TableFooterRow>...</TableFooterRow></TableFooter>
 *
 * @cckPart footer
 */
export type TableFooterProps = NoProps;

/**
 * A row of the footer. It renders a `<tr>`.
 *
 * @example
 * <TableFooterRow><TableFooterCell>Sum</TableFooterCell></TableFooterRow>
 *
 * @cckPart footerRow
 */
export type TableFooterRowProps = NoProps;

/**
 * A cell of the footer. It renders a `<td>`.
 *
 * @example
 * <TableFooterCell colspan="3">Sum</TableFooterCell>
 *
 * @cckPart footerCell
 */
export type TableFooterCellProps = NoProps;
