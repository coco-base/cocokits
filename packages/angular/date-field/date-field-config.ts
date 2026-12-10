import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { injectComponentConfig, provideComponentConfig } from '@cocokits/angular-core';
import type { DateFieldConfig } from '@cocokits/machines/date-field';

/**
 * The configuration of every Date field below the provider. Give it with `provideCckDateFieldConfig()`, `CCK_DATE_FIELD_CONFIG` or the
 * `dateField` key of `provideCckConfig()`. An input on a Date field wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export type CckDateFieldConfig = DateFieldConfig;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Date field, app-wide. */
    dateField?: CckDateFieldConfig | undefined;
  }
}

/**
 * The configuration of every Date field below the provider. A raw `useValue` is the whole config of this level; use `provideCckDateFieldConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_DATE_FIELD_CONFIG, useValue: { labels: { empty: 'Leer' } } }]
 */
export const CCK_DATE_FIELD_CONFIG: InjectionToken<CckDateFieldConfig | Signal<CckDateFieldConfig>> =
  new InjectionToken<CckDateFieldConfig | Signal<CckDateFieldConfig>>('CCK_DATE_FIELD_CONFIG');

/**
 * Gives the configuration to every Date field below it. It merges key by key over the config of a provider above; the texts in `labels` merge one text at a time.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckDateFieldConfig({ labels: { yearPlaceholder: 'jjjj' } })]
 */
export function provideCckDateFieldConfig(config: CckDateFieldConfig | Signal<CckDateFieldConfig>): Provider {
  return provideComponentConfig(CCK_DATE_FIELD_CONFIG, config);
}

const DEFAULTS: CckDateFieldConfig = {};

/**
 * Reads the Date field config by the precedence rule: the instance values, the providers, the app-wide key, the
 * defaults. Call it in an injection context. A block built on the Date field reads the same config with it.
 *
 * @param instanceValues - The values set on the instance, read when the config is read.
 * @returns The merged config, as a signal.
 * @internal
 */
export function injectDateFieldConfig(instanceValues?: () => Partial<CckDateFieldConfig>): Signal<CckDateFieldConfig> {
  return injectComponentConfig('dateField', CCK_DATE_FIELD_CONFIG, DEFAULTS, instanceValues);
}
