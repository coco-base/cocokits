import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';

/**
 * The configuration of every Toggle group below the provider. Give it with `provideCckToggleGroupConfig()`,
 * `CCK_TOGGLE_GROUP_CONFIG` or the `toggleGroup` key of `provideCckConfig()`. An input on a group wins over it, then
 * the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckToggleGroupConfig {
  /**
   * Whether a press by the user may not leave the group with nothing pressed: `true` keeps the last pressed Toggle pressed.
   * @defaultValue false
   */
  readonly disallowEmpty?: boolean | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Toggle group, app-wide. */
    toggleGroup?: CckToggleGroupConfig | undefined;
  }
}

/**
 * The configuration of every Toggle group below the provider. A raw `useValue` is the whole config of this level; use `provideCckToggleGroupConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TOGGLE_GROUP_CONFIG, useValue: { disallowEmpty: true } }]
 */
export const CCK_TOGGLE_GROUP_CONFIG: InjectionToken<CckToggleGroupConfig | Signal<CckToggleGroupConfig>> =
  new InjectionToken<CckToggleGroupConfig | Signal<CckToggleGroupConfig>>('CCK_TOGGLE_GROUP_CONFIG');

/**
 * Gives the configuration to every Toggle group below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckToggleGroupConfig({ disallowEmpty: true })]
 */
export function provideCckToggleGroupConfig(config: CckToggleGroupConfig | Signal<CckToggleGroupConfig>): Provider {
  return provideComponentConfig(CCK_TOGGLE_GROUP_CONFIG, config);
}
