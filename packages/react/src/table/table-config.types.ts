import type { TableComparator, TableMatcher } from '@cocokits/machines/table';
import type { TableRootProps } from './table.types';

/**
 * The config of the Table: the defaults that every Table below a provider takes for the props it does not set. The
 * keys mean the same as the props of `Table.Root`, except `matchers` and `comparators`.
 */
export interface TableConfig extends Pick<TableRootProps, 'sortStart' | 'sortDisableClear' | 'labels' | 'rowConfig'> {
  /**
   * Named filter rules every `useTableData` of the app can use by name. A rule of the data source with the same name
   * wins over it.
   *
   * When not set, only the built-in rules and the rules of the data source apply.
   *
   * @remarks Only `useTableData` reads it, where it is called, so put the provider above that component.
   */
  readonly matchers?: Readonly<Record<string, TableMatcher<unknown>>> | undefined;
  /**
   * Named comparators every column can use by name in its `compare` option.
   *
   * When not set, a column uses the built-in comparison.
   *
   * @remarks Only `useTableData` reads it, where it is called, so put the provider above that component.
   */
  readonly comparators?: Readonly<Record<string, TableComparator>> | undefined;
}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Table, as the app-wide `table` key. */
    readonly table?: TableConfig | undefined;
  }
}
