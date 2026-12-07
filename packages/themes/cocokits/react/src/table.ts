import { Table as BaseTable } from '@cocokits/react/table';
import { TableRoot, type TableRootComponent } from './table-root';
import { TableRow, type TableRowComponent } from './table-row';

/** The cocokits {@link Table} parts: the themed `Root` and `Row`, and the base parts. */
interface TableNamespace extends Omit<typeof BaseTable, 'Root' | 'Row'> {
  readonly Root: TableRootComponent;
  readonly Row: TableRowComponent;
}

/**
 * The cocokits Table as a namespace: the themed `Table.Root` (it takes the seven table options) and `Table.Row` (it
 * takes `color`), and the base `Table.Container`, `Table.Caption`, `Table.Header`, `Table.HeaderRow`,
 * `Table.HeaderCell`, `Table.SortTrigger`, `Table.Body`, `Table.RowHeaderCell`, `Table.Cell`, `Table.ExpandTrigger`,
 * `Table.DetailRow`, `Table.DetailCell`, `Table.EmptyRow`, `Table.EmptyCell`, `Table.Footer`, `Table.FooterRow` and
 * `Table.FooterCell`, which the theme styles.
 */
export const Table: TableNamespace = { ...BaseTable, Root: TableRoot, Row: TableRow };
