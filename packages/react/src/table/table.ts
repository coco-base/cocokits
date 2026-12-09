import { TableContainer } from './table-container';
import { TableDetailRow } from './table-detail-row';
import { TableExpandTrigger } from './table-expand-trigger';
import { TableHeaderCell } from './table-header-cell';
import { TableRoot } from './table-root';
import { TableRow } from './table-row';
import { TableSortTrigger } from './table-sort-trigger';
import {
  TableBody,
  TableCaption,
  TableCell,
  TableDetailCell,
  TableEmptyCell,
  TableEmptyRow,
  TableFooter,
  TableFooterCell,
  TableFooterRow,
  TableHeader,
  TableHeaderRow,
  TableRowHeaderCell,
} from './table-static-parts';
import type {
  TableContainerProps,
  TableDetailRowProps,
  TableExpandTriggerProps,
  TableHeaderCellProps,
  TablePart,
  TableRootProps,
  TableRowProps,
  TableSortTriggerProps,
} from './table.types';
import type * as Static from './table-static.types';

/** The shape of the {@link Table} namespace. */
interface TableNamespace {
  readonly Container: TablePart<TableContainerProps>;
  readonly Root: TablePart<TableRootProps>;
  readonly Caption: TablePart<Static.TableCaptionProps>;
  readonly Header: TablePart<Static.TableHeaderProps>;
  readonly HeaderRow: TablePart<Static.TableHeaderRowProps>;
  readonly HeaderCell: TablePart<TableHeaderCellProps>;
  readonly SortTrigger: TablePart<TableSortTriggerProps>;
  readonly Body: TablePart<Static.TableBodyProps>;
  readonly Row: TablePart<TableRowProps>;
  readonly RowHeaderCell: TablePart<Static.TableRowHeaderCellProps>;
  readonly Cell: TablePart<Static.TableCellProps>;
  readonly ExpandTrigger: TablePart<TableExpandTriggerProps>;
  readonly DetailRow: TablePart<TableDetailRowProps>;
  readonly DetailCell: TablePart<Static.TableDetailCellProps>;
  readonly EmptyRow: TablePart<Static.TableEmptyRowProps>;
  readonly EmptyCell: TablePart<Static.TableEmptyCellProps>;
  readonly Footer: TablePart<Static.TableFooterProps>;
  readonly FooterRow: TablePart<Static.TableFooterRowProps>;
  readonly FooterCell: TablePart<Static.TableFooterCellProps>;
}

/**
 * The Table parts as a namespace: `Table.Container`, `Table.Root`, `Table.Caption`, `Table.Header`,
 * `Table.HeaderRow`, `Table.HeaderCell`, `Table.SortTrigger`, `Table.Body`, `Table.Row`, `Table.RowHeaderCell`,
 * `Table.Cell`, `Table.ExpandTrigger`, `Table.DetailRow`, `Table.DetailCell`, `Table.EmptyRow`, `Table.EmptyCell`,
 * `Table.Footer`, `Table.FooterRow` and `Table.FooterCell`. A native table with a sort, expandable rows and row facts.
 */
export const Table: TableNamespace = {
  Container: TableContainer,
  Root: TableRoot,
  Caption: TableCaption,
  Header: TableHeader,
  HeaderRow: TableHeaderRow,
  HeaderCell: TableHeaderCell,
  SortTrigger: TableSortTrigger,
  Body: TableBody,
  Row: TableRow,
  RowHeaderCell: TableRowHeaderCell,
  Cell: TableCell,
  ExpandTrigger: TableExpandTrigger,
  DetailRow: TableDetailRow,
  DetailCell: TableDetailCell,
  EmptyRow: TableEmptyRow,
  EmptyCell: TableEmptyCell,
  Footer: TableFooter,
  FooterRow: TableFooterRow,
  FooterCell: TableFooterCell,
};
