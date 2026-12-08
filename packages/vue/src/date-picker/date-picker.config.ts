import type { DatePickerConfig } from '@cocokits/machines/date-picker';
import { createComponentConfig } from '@cocokits/vue-core';

export type { DatePickerConfig };

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The config of every Date picker and Date range picker, as the app-wide `datePicker` key. */
    readonly datePicker?: DatePickerConfig | undefined;
  }
}

/** The built-in config of the Date picker and the Date range picker. */
const DEFAULTS: DatePickerConfig = { closeOnSelect: true };

const datePicker = createComponentConfig('datePicker', DEFAULTS);

/**
 * Sets the `DatePickerConfig` keys for every Date picker and Date range picker below the calling component. Call it in
 * `setup`.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a
 * time. The props of the picker win over it, and it wins over the app-wide `datePicker` key of `provideConfig`. The
 * segment texts come from `provideDateFieldConfig` and the calendar texts from `provideCalendarConfig`.
 *
 * @param config - The config, a ref or a getter (a changed value reaches the mounted pickers).
 * @example
 * provideDatePickerConfig({ closeOnSelect: false });
 */
export const provideDatePickerConfig = datePicker.provideConfig;

/**
 * Resolves the config of one picker: its own values, the providers, the app-wide `datePicker` key, the defaults.
 *
 * @internal
 */
export const useDatePickerConfig = datePicker.useConfig;
