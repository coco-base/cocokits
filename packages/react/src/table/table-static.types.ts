import type { ComponentPropsWithRef, ReactNode } from 'react';

/** Props of the {@link TableCaption}. Native `caption` props pass through. */
export interface TableCaptionProps extends Omit<ComponentPropsWithRef<'caption'>, 'color'> {
  /**
   * The name of the table, as text. When not set, the caption is empty.
   *
   * @example
   * <Table.Caption>Orders</Table.Caption>
   * @cckSemantic table.caption.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableHeader}. Native `thead` props pass through. */
export interface TableHeaderProps extends Omit<ComponentPropsWithRef<'thead'>, 'color'> {
  /**
   * The header rows: one or more `Table.HeaderRow`. When not set, the header is empty.
   *
   * @example
   * <Table.Header>
   *   <Table.HeaderRow>...</Table.HeaderRow>
   * </Table.Header>
   * @cckSemantic table.header.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableHeaderRow}. Native `tr` props pass through. */
export interface TableHeaderRowProps extends Omit<ComponentPropsWithRef<'tr'>, 'color'> {
  /**
   * The header cells of the row: `Table.HeaderCell`. When not set, the row is empty.
   *
   * @example
   * <Table.HeaderRow>
   *   <Table.HeaderCell>Name</Table.HeaderCell>
   * </Table.HeaderRow>
   * @cckSemantic table.headerRow.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableBody}. Native `tbody` props pass through. */
export interface TableBodyProps extends Omit<ComponentPropsWithRef<'tbody'>, 'color'> {
  /**
   * The rows of the body: `Table.Row`, `Table.DetailRow` and `Table.EmptyRow`. When not set, the body is empty.
   *
   * @example
   * <Table.Body>
   *   <Table.Row>...</Table.Row>
   * </Table.Body>
   * @cckSemantic table.body.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableRowHeaderCell}. Native `th` props pass through. */
export interface TableRowHeaderCellProps extends Omit<ComponentPropsWithRef<'th'>, 'color'> {
  /**
   * The content that names its row. When not set, the cell is empty.
   *
   * @example
   * <Table.RowHeaderCell>Order 1042</Table.RowHeaderCell>
   * @cckSemantic table.rowHeaderCell.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableCell}. Native `td` props pass through. */
export interface TableCellProps extends Omit<ComponentPropsWithRef<'td'>, 'color'> {
  /**
   * The content of the cell. When not set, the cell is empty.
   *
   * @example
   * <Table.Cell>$20</Table.Cell>
   * @cckSemantic table.cell.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableDetailCell}. Native `td` props pass through. */
export interface TableDetailCellProps extends Omit<ComponentPropsWithRef<'td'>, 'color'> {
  /**
   * The detail content. Set `colSpan` to the number of columns. When not set, the cell is empty.
   *
   * @example
   * <Table.DetailCell colSpan={3}>Shipped on Monday.</Table.DetailCell>
   * @cckSemantic table.detailCell.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableEmptyRow}. Native `tr` props pass through. */
export interface TableEmptyRowProps extends Omit<ComponentPropsWithRef<'tr'>, 'color'> {
  /**
   * The empty cell. Render the row yourself when there are no rows. When not set, the row is empty.
   *
   * @example
   * <Table.EmptyRow>
   *   <Table.EmptyCell colSpan={3}>No orders</Table.EmptyCell>
   * </Table.EmptyRow>
   * @cckSemantic table.emptyRow.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableEmptyCell}. Native `td` props pass through. */
export interface TableEmptyCellProps extends Omit<ComponentPropsWithRef<'td'>, 'color'> {
  /**
   * The message, for example text and a button. Set `colSpan` to the number of columns. When not set, the cell is empty.
   *
   * @example
   * <Table.EmptyCell colSpan={3}>No orders</Table.EmptyCell>
   * @cckSemantic table.emptyCell.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableFooter}. Native `tfoot` props pass through. */
export interface TableFooterProps extends Omit<ComponentPropsWithRef<'tfoot'>, 'color'> {
  /**
   * The footer rows: one or more `Table.FooterRow`. When not set, the footer is empty.
   *
   * @example
   * <Table.Footer>
   *   <Table.FooterRow>...</Table.FooterRow>
   * </Table.Footer>
   * @cckSemantic table.footer.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableFooterRow}. Native `tr` props pass through. */
export interface TableFooterRowProps extends Omit<ComponentPropsWithRef<'tr'>, 'color'> {
  /**
   * The footer cells of the row: `Table.FooterCell`. When not set, the row is empty.
   *
   * @example
   * <Table.FooterRow>
   *   <Table.FooterCell colSpan={3}>Sum</Table.FooterCell>
   * </Table.FooterRow>
   * @cckSemantic table.footerRow.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link TableFooterCell}. Native `td` props pass through. */
export interface TableFooterCellProps extends Omit<ComponentPropsWithRef<'td'>, 'color'> {
  /**
   * The content of the cell. Set `colSpan` to the number of columns it spans. When not set, the cell is empty.
   *
   * @example
   * <Table.FooterCell colSpan={3}>Sum</Table.FooterCell>
   * @cckSemantic table.footerCell.default
   */
  readonly children?: ReactNode | undefined;
}
