import { InjectionToken, computed, type Provider, type Signal } from '@angular/core';
import { injectComponentConfig, provideComponentConfig } from '@cocokits/angular-core';
import { CCK_POPOVER_CONFIG } from '@cocokits/angular/popover';
import type { DatePickerConfig } from '@cocokits/machines/date-picker';
import type { PopoverSide } from '@cocokits/machines/popover';

/**
 * The configuration of every Date picker and Date range picker below the provider. Give it with
 * `provideCckDatePickerConfig()`, `CCK_DATE_PICKER_CONFIG` or the `datePicker` key of `provideCckConfig()`. An input on
 * a picker wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 *
 * @remarks `labels` merges one text at a time. The segment texts come from the Date field config (`dateField`), the
 * calendar texts and the week start from the Calendar config (`calendar`).
 */
export type CckDatePickerConfig = DatePickerConfig;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Date picker and Date range picker, app-wide. */
    datePicker?: CckDatePickerConfig | undefined;
  }
}

/**
 * The configuration of every Date picker below the provider. A raw `useValue` is the whole config of this level; use `provideCckDatePickerConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_DATE_PICKER_CONFIG, useValue: { closeOnSelect: false } }]
 */
export const CCK_DATE_PICKER_CONFIG: InjectionToken<CckDatePickerConfig | Signal<CckDatePickerConfig>> =
  new InjectionToken<CckDatePickerConfig | Signal<CckDatePickerConfig>>('CCK_DATE_PICKER_CONFIG');

/**
 * Gives the configuration to every Date picker and Date range picker below it. It merges key by key over the config of a provider above; the texts in `labels` merge one text at a time.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckDatePickerConfig({ closeOnSelect: false, labels: { openCalendar: 'Kalender öffnen' } })]
 */
export function provideCckDatePickerConfig(config: CckDatePickerConfig | Signal<CckDatePickerConfig>): Provider {
  return provideComponentConfig(CCK_DATE_PICKER_CONFIG, config);
}

const DEFAULTS: CckDatePickerConfig = { closeOnSelect: true };

/**
 * Reads the Date picker config by the precedence rule: the instance values, the providers, the app-wide key, the
 * defaults. Call it in an injection context.
 *
 * @param instanceValues - The values set on the instance, read when the config is read.
 * @returns The merged config, as a signal.
 * @internal
 */
export function injectDatePickerConfig(
  instanceValues?: () => Partial<CckDatePickerConfig>,
): Signal<CckDatePickerConfig> {
  return injectComponentConfig('datePicker', CCK_DATE_PICKER_CONFIG, DEFAULTS, instanceValues);
}

const POPUP_DEFAULTS: { readonly side: PopoverSide } = { side: 'bottom' };

/**
 * Reads the side of the popup: the `side` input, then the Popover config, then `'bottom'`. A picker lines up its popup
 * itself, so an `align` of the Popover config is not read. Call it in an injection context.
 *
 * @param side - Reads the `side` input.
 * @returns The side, as a signal.
 * @internal
 */
export function injectPopupSide(side: () => PopoverSide | undefined): Signal<PopoverSide> {
  const config = injectComponentConfig('popover', CCK_POPOVER_CONFIG, POPUP_DEFAULTS, () => ({ side: side() }));
  return computed(() => config().side);
}
