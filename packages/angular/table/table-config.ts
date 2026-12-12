import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type {
  TableComparator,
  TableLabels,
  TableMatcher,
  TableRowConfig,
  TableRowState,
  TableSortDirection,
} from '@cocokits/machines/table';

/**
 * The options of every table below the provider. Give it with `provideCckTableConfig()`, `CCK_TABLE_CONFIG` or the
 * `table` key of `provideCckConfig()`. An input on the table wins over it, then the nearest provider, then the
 * app-wide key, then the built-in default.
 */
export interface CckTableConfig {
  /**
   * The direction a column starts with when a first press sorts it.
   * @defaultValue 'ascending'
   */
  readonly sortStart?: TableSortDirection | undefined;
  /**
   * Whether the cycle of a column ends at the start direction instead of clearing the sort on the third press.
   * @defaultValue false
   */
  readonly sortDisableClear?: boolean | undefined;
  /**
   * The built-in texts. `expandTrigger` names an expand trigger that has no label of its own.
   * @defaultValue { expandTrigger: 'Toggle details' }
   */
  readonly labels?: Partial<TableLabels> | undefined;
  /**
   * A function that gives each row a tone, a disabled state and a description from the facts of the row.
   * @remarks The tone is the value of the `color` option of your theme, and the description becomes `aria-description` of the row.
   */
  readonly rowConfig?: ((row: TableRowState) => TableRowConfig) | undefined;
  /**
   * Named filter rules every data source of the app can use by name. A rule of the data source with the same name wins over it.
   * @remarks Read by `CckTableDataSource` only, where the data source is created.
   */
  readonly matchers?: Readonly<Record<string, TableMatcher<unknown>>> | undefined;
  /**
   * Named comparators every column can use by name in its `compare` option.
   * @remarks Read by `CckTableDataSource` only, where the data source is created.
   */
  readonly comparators?: Readonly<Record<string, TableComparator>> | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The options of every table, app-wide. */
    table?: CckTableConfig | undefined;
  }
}

/**
 * The options of every table below the provider. A raw `useValue` is the whole config of this level; use `provideCckTableConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TABLE_CONFIG, useValue: { sortDisableClear: true } }]
 */
export const CCK_TABLE_CONFIG: InjectionToken<CckTableConfig | Signal<CckTableConfig>> = new InjectionToken<
  CckTableConfig | Signal<CckTableConfig>
>('CCK_TABLE_CONFIG');

/**
 * Gives the options to every table below it. It merges key by key over the config of a provider above.
 * Give one key and the others keep their built-in defaults.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckTableConfig({ sortDisableClear: true })]
 */
export function provideCckTableConfig(config: CckTableConfig | Signal<CckTableConfig>): Provider {
  return provideComponentConfig(CCK_TABLE_CONFIG, config);
}
