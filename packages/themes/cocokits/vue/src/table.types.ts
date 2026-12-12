import type { TableRootProps as BaseTableRootProps, TableRowProps as BaseTableRowProps } from '@cocokits/vue/table';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TableOptions = CocokitsThemeConfig['components']['table'];

/** The `size` values of the cocokits theme. */
export type TableSize = TableOptions['size']['values'][number];
/** The `gridLines` values of the cocokits theme. */
export type TableGridLines = TableOptions['gridLines']['values'][number];
/** The `color` values of the cocokits theme. */
export type TableRowColor = TableOptions['color']['values'][number];

/**
 * Props of the cocokits TableRoot. It renders the base TableRoot and supplies `size`, `gridLines`, `hoverEffect`,
 * `striped`, `stickyHeader`, `stickyFooter`, `stickyFirstColumn` and `stickyLastColumn` to it, which renders the `data-*`
 * attributes on the root. Each option resolves as own option, then `ThemeProvider` override, then config default;
 * `null` removes the attribute. Bind the sort with `v-model:sort` and the expanded rows with
 * `v-model:expandedKeys`; native attributes fall through to the base.
 *
 * @example
 * <TableRoot aria-label="Orders" size="sm" grid-lines="full" hover-effect striped>
 *   <TableBody><TableRow><TableCell>$20</TableCell></TableRow></TableBody>
 * </TableRoot>
 * @cckPart root
 */
export interface TableRootProps extends BaseTableRootProps {
  /**
   * Minimum row height and cell padding; the text stays the same.
   */
  readonly size?: TableSize | null | undefined;
  /**
   * Dividers: between rows, between rows and columns, or none.
   */
  readonly gridLines?: TableGridLines | null | undefined;
  /**
   * Highlights the body row under the pointer.
   */
  readonly hoverEffect?: boolean | null | undefined;
  /**
   * Gives every second body row a tint. The rows need an `index` for it.
   */
  readonly striped?: boolean | null | undefined;
  /**
   * Keeps the header cells at the top of the scroll box. Needs a container with a fixed height that scrolls.
   */
  readonly stickyHeader?: boolean | null | undefined;
  /**
   * Keeps the footer cells at the bottom of the scroll box. Needs a container with a fixed height that scrolls.
   */
  readonly stickyFooter?: boolean | null | undefined;
  /**
   * Keeps the first cell of every row at the start of the scroll box. Needs a container that scrolls sideways.
   */
  readonly stickyFirstColumn?: boolean | null | undefined;
  /**
   * Keeps the last cell of every row at the end of the scroll box. Needs a container that scrolls sideways.
   */
  readonly stickyLastColumn?: boolean | null | undefined;
}

/**
 * Props of the cocokits TableRow. It renders the base TableRow and supplies `color` to it, which renders
 * `data-color` on the row. The tone of `rowConfig` wins over this option, then come the `ThemeProvider` override and
 * the config default (no color); `null` removes the attribute.
 *
 * @example
 * <TableRow value="a" color="danger"><TableCell>Offline</TableCell></TableRow>
 * @cckPart row
 */
export interface TableRowProps extends BaseTableRowProps {
  /**
   * Status tint of a row. Show the status as text in a cell too: color is never the only sign.
   */
  readonly color?: TableRowColor | null | undefined;
}
