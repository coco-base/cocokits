import { CckTable } from './table';
import { CckTableHeaderCell, CckTableSortTrigger } from './table-header-cell';
import {
  CckTableBody,
  CckTableCaption,
  CckTableCell,
  CckTableContainer,
  CckTableDetailCell,
  CckTableEmptyCell,
  CckTableEmptyRow,
  CckTableFooter,
  CckTableFooterCell,
  CckTableFooterRow,
  CckTableHeader,
  CckTableHeaderRow,
  CckTableRowHeaderCell,
} from './table-part';
import { CckTableDetailRow, CckTableExpandTrigger, CckTableRow } from './table-row';

export { CckTable } from './table';
export { CCK_TABLE_CONFIG, provideCckTableConfig } from './table-config';
export type { CckTableConfig } from './table-config';
export { CckTableHeaderCell, CckTableSortTrigger } from './table-header-cell';
export {
  CckTableBody,
  CckTableCaption,
  CckTableCell,
  CckTableContainer,
  CckTableDetailCell,
  CckTableEmptyCell,
  CckTableEmptyRow,
  CckTableFooter,
  CckTableFooterCell,
  CckTableFooterRow,
  CckTableHeader,
  CckTableHeaderRow,
  CckTableRowHeaderCell,
} from './table-part';
export { CckTableDetailRow, CckTableExpandTrigger, CckTableRow } from './table-row';
export { CckTableDataSource } from './table-data-source';
export type { CckTableDataSourceOptions } from './table-data-source';
export { compareValues, textMatcher } from '@cocokits/cdk/i18n';
export type { TextMatcher } from '@cocokits/cdk/i18n';
export { filterTableRows, pageTableRows, queryTableRows, sortRows, toTableCsv } from '@cocokits/machines/table';
export type {
  TableChangeReason,
  TableColumnFilter,
  TableColumnOptions,
  TableComparator,
  TableCsvColumn,
  TableCsvOptions,
  TableDataPage,
  TableDataRequest,
  TableExpandMode,
  TableLabels,
  TableMatcher,
  TableQuery,
  TableQueryOptions,
  TableQueryResult,
  TableRowConfig,
  TableRowState,
  TableSort,
  TableSortDirection,
  TableSortRowsOptions,
} from '@cocokits/machines/table';

/**
 * Everything you need to write a Table in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckTableImports]
 */
export const CckTableImports = [
  CckTableContainer,
  CckTable,
  CckTableCaption,
  CckTableHeader,
  CckTableHeaderRow,
  CckTableHeaderCell,
  CckTableSortTrigger,
  CckTableBody,
  CckTableRow,
  CckTableRowHeaderCell,
  CckTableCell,
  CckTableExpandTrigger,
  CckTableDetailRow,
  CckTableDetailCell,
  CckTableEmptyRow,
  CckTableEmptyCell,
  CckTableFooter,
  CckTableFooterRow,
  CckTableFooterCell,
] as const;
