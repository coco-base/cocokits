import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { TimePickerConfig } from '@cocokits/machines/time-picker';

/**
 * The configuration of every Time picker below the provider.
 *
 * @remarks
 * Give it with `provideCckTimePickerConfig()`, `CCK_TIME_PICKER_CONFIG` or the `timePicker` key of `provideCckConfig()`.
 * An input on a Time picker wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 * The texts of the segments, the hour cycle and the granularity come from the Time field config.
 */
export type CckTimePickerConfig = TimePickerConfig;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Time picker, app-wide. */
    timePicker?: CckTimePickerConfig | undefined;
  }
}

/**
 * The configuration of every Time picker below the provider. A raw `useValue` is the whole config of this level; use `provideCckTimePickerConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TIME_PICKER_CONFIG, useValue: { interval: '15m' } }]
 */
export const CCK_TIME_PICKER_CONFIG: InjectionToken<CckTimePickerConfig | Signal<CckTimePickerConfig>> =
  new InjectionToken<CckTimePickerConfig | Signal<CckTimePickerConfig>>('CCK_TIME_PICKER_CONFIG');

/**
 * Gives the configuration to every Time picker below it. It merges key by key over the config of a provider above; the texts in `labels` merge one text at a time.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckTimePickerConfig({ interval: '15m', labels: { trigger: 'Pick a time' } })]
 */
export function provideCckTimePickerConfig(config: CckTimePickerConfig | Signal<CckTimePickerConfig>): Provider {
  return provideComponentConfig(CCK_TIME_PICKER_CONFIG, config);
}
