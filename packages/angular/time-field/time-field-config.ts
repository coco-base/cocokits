import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { injectComponentConfig, provideComponentConfig } from '@cocokits/angular-core';
import type { TimeFieldConfig } from '@cocokits/machines/time-field';

/**
 * The configuration of every Time field below the provider. Give it with `provideCckTimeFieldConfig()`, `CCK_TIME_FIELD_CONFIG` or the
 * `timeField` key of `provideCckConfig()`. An input on a Time field wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export type CckTimeFieldConfig = TimeFieldConfig;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Time field, app-wide. */
    timeField?: CckTimeFieldConfig | undefined;
  }
}

/**
 * The configuration of every Time field below the provider. A raw `useValue` is the whole config of this level; use `provideCckTimeFieldConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TIME_FIELD_CONFIG, useValue: { hourCycle: 24 } }]
 */
export const CCK_TIME_FIELD_CONFIG: InjectionToken<CckTimeFieldConfig | Signal<CckTimeFieldConfig>> =
  new InjectionToken<CckTimeFieldConfig | Signal<CckTimeFieldConfig>>('CCK_TIME_FIELD_CONFIG');

/**
 * Gives the configuration to every Time field below it. It merges key by key over the config of a provider above; the texts in `labels` merge one text at a time.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckTimeFieldConfig({ hourCycle: 24, granularity: 'second' })]
 */
export function provideCckTimeFieldConfig(config: CckTimeFieldConfig | Signal<CckTimeFieldConfig>): Provider {
  return provideComponentConfig(CCK_TIME_FIELD_CONFIG, config);
}

const DEFAULTS: CckTimeFieldConfig = {};

/**
 * Reads the Time field config by the precedence rule: the instance values, the providers, the app-wide key, the
 * defaults. Call it in an injection context. A block built on the Time field reads the same config with it.
 *
 * @param instanceValues - The values set on the instance, read when the config is read.
 * @returns The merged config, as a signal.
 * @internal
 */
export function injectTimeFieldConfig(instanceValues?: () => Partial<CckTimeFieldConfig>): Signal<CckTimeFieldConfig> {
  return injectComponentConfig('timeField', CCK_TIME_FIELD_CONFIG, DEFAULTS, instanceValues);
}
