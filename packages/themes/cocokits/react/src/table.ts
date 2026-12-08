import { Table as BaseTable } from '@cocokits/react/table';
import { TableRoot, type TableRootComponent } from './table-root';
import { TableRow, type TableRowComponent } from './table-row';

/** The cocokits {@link Table} parts: the themed `Root` and `Row`, and the base parts. */
interface TableNamespace {
  readonly Root: TableRootComponent;
  readonly Row: TableRowComponent;
  readonly Container: typeof BaseTable.Container;
  readonly Caption: typeof BaseTable.Caption;
  readonly Header: typeof BaseTable.Header;
  readonly HeaderRow: typeof BaseTable.HeaderRow;
  readonly HeaderCell: typeof BaseTable.HeaderCell;
  readonly SortTrigger: typeof BaseTable.SortTrigger;
  readonly Body: typeof BaseTable.Body;
  readonly RowHeaderCell: typeof BaseTable.RowHeaderCell;
  readonly Cell: typeof BaseTable.Cell;
  readonly ExpandTrigger: typeof BaseTable.ExpandTrigger;
  readonly DetailRow: typeof BaseTable.DetailRow;
  readonly DetailCell: typeof BaseTable.DetailCell;
  readonly EmptyRow: typeof BaseTable.EmptyRow;
  readonly EmptyCell: typeof BaseTable.EmptyCell;
  readonly Footer: typeof BaseTable.Footer;
  readonly FooterRow: typeof BaseTable.FooterRow;
  readonly FooterCell: typeof BaseTable.FooterCell;
}

/**
 * The cocokits Table as a namespace: the themed `Table.Root` (it takes the seven table options) and `Table.Row` (it
 * takes `color`), and the base `Table.Container`, `Table.Caption`, `Table.Header`, `Table.HeaderRow`,
 * `Table.HeaderCell`, `Table.SortTrigger`, `Table.Body`, `Table.RowHeaderCell`, `Table.Cell`, `Table.ExpandTrigger`,
 * `Table.DetailRow`, `Table.DetailCell`, `Table.EmptyRow`, `Table.EmptyCell`, `Table.Footer`, `Table.FooterRow` and
 * `Table.FooterCell`, which the theme styles.
 */
export const Table: TableNamespace = {
  Root: TableRoot,
  Row: TableRow,
  Container: BaseTable.Container,
  Caption: BaseTable.Caption,
  Header: BaseTable.Header,
  HeaderRow: BaseTable.HeaderRow,
  HeaderCell: BaseTable.HeaderCell,
  SortTrigger: BaseTable.SortTrigger,
  Body: BaseTable.Body,
  RowHeaderCell: BaseTable.RowHeaderCell,
  Cell: BaseTable.Cell,
  ExpandTrigger: BaseTable.ExpandTrigger,
  DetailRow: BaseTable.DetailRow,
  DetailCell: BaseTable.DetailCell,
  EmptyRow: BaseTable.EmptyRow,
  EmptyCell: BaseTable.EmptyCell,
  Footer: BaseTable.Footer,
  FooterRow: BaseTable.FooterRow,
  FooterCell: BaseTable.FooterCell,
};
