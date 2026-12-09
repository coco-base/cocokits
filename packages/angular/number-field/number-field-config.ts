import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { NumberFieldConfig, NumberFieldLabels } from '@cocokits/machines/number-field';

/**
 * The configuration of every Number field below the provider. Give it with `provideCckNumberFieldConfig()`, `CCK_NUMBER_FIELD_CONFIG` or the `numberField` key of `provideCckConfig()`.
 *
 * @remarks The `labels` input of a Number field wins over it, then the nearest provider, then the app-wide key, then the built-in English texts. Each label is merged on its own.
 */
export type CckNumberFieldConfig = NumberFieldConfig;

/** The names of the two stepper buttons, as the config and the `labels` input take them. */
export type CckNumberFieldLabels = NumberFieldLabels;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Number field, app-wide. */
    numberField?: CckNumberFieldConfig | undefined;
  }
}

/**
 * The configuration of every Number field below the provider. A raw `useValue` is the whole config of this level; use `provideCckNumberFieldConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_NUMBER_FIELD_CONFIG, useValue: { labels: { increment: 'Mehr' } } }]
 */
export const CCK_NUMBER_FIELD_CONFIG: InjectionToken<CckNumberFieldConfig | Signal<CckNumberFieldConfig>> =
  new InjectionToken<CckNumberFieldConfig | Signal<CckNumberFieldConfig>>('CCK_NUMBER_FIELD_CONFIG');

/**
 * Gives the configuration to every Number field below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckNumberFieldConfig({ labels: { increment: 'Mehr', decrement: 'Weniger' } })]
 */
export function provideCckNumberFieldConfig(config: CckNumberFieldConfig | Signal<CckNumberFieldConfig>): Provider {
  return provideComponentConfig(CCK_NUMBER_FIELD_CONFIG, config);
}
