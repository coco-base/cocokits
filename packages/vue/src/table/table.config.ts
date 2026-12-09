import { createComponentConfig } from '@cocokits/vue-core';
import type { TableRootProps } from './table.types';

/**
 * The defaults of every Table below the provider. A prop of the `TableRoot` wins over it, and it wins over the
 * app-wide `table` key. The keys mean the same as the props of `TableRoot`.
 */
export type TableConfig = Pick<TableRootProps, 'sortStart' | 'sortDisableClear' | 'labels' | 'rowConfig'>;

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Table. */
    readonly table?: TableConfig | undefined;
  }
}

const DEFAULTS: TableConfig = { sortStart: 'ascending', sortDisableClear: false };

const table = createComponentConfig('table', DEFAULTS);

/**
 * Sets the defaults of every Table below the calling component. It merges over an outer call: the nearest value of
 * each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Tables).
 * @example
 * provideTableConfig({ sortDisableClear: true, labels: { expandTrigger: 'Show details' } });
 */
export const provideTableConfig = table.provideConfig;

/**
 * Resolves the config of one Table: its own values, the providers, the app-wide `table` key, the defaults.
 *
 * @internal
 */
export const useTableConfig = table.useConfig;
