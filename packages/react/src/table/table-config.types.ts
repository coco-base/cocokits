import type { TableRootProps } from './table.types';

/**
 * The config of the Table: the defaults that every Table below a provider takes for the props it does not set. The
 * keys mean the same as the props of `Table.Root`.
 */
export type TableConfig = Pick<TableRootProps, 'sortStart' | 'sortDisableClear' | 'labels' | 'rowConfig'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Table, as the app-wide `table` key. */
    readonly table?: TableConfig | undefined;
  }
}
