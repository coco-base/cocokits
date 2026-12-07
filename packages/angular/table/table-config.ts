import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { TableConfigMembers } from '@cocokits/machines/table';

/**
 * The options of every table below the provider. Give it with `provideCckTableConfig()`, `CCK_TABLE_CONFIG` or the
 * `table` key of `provideCckConfig()`. An input on the table wins over it, then the nearest provider, then the
 * app-wide key, then the built-in default.
 */
export type CckTableConfig = TableConfigMembers;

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
