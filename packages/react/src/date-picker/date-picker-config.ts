'use client';

import type { DatePickerConfig } from '@cocokits/machines/date-picker';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Date picker and Date range picker, as the app-wide `datePicker` key. */
    readonly datePicker?: DatePickerConfig | undefined;
  }
}

/** The built-in config of the Date picker and the Date range picker. */
const DATE_PICKER_DEFAULTS = { closeOnSelect: true } satisfies DatePickerConfig;

const { ConfigProvider, useConfig } = createComponentConfig('datePicker', DATE_PICKER_DEFAULTS);

/**
 * Gives the `DatePickerConfig` keys, as props, to every Date picker and Date range picker inside it. It renders no
 * element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a
 * time. The props of the picker win over it, and it wins over the app-wide `datePicker` key of `ConfigProvider`. The
 * segment texts come from `DateFieldConfigProvider` and the calendar texts from `CalendarConfigProvider`.
 *
 * @example
 * <DatePickerConfigProvider closeOnSelect={false}>
 *   <DatePicker.Root aria-label="Birthday" />
 * </DatePickerConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const DatePickerConfigProvider: ComponentConfigProvider<DatePickerConfig> = ConfigProvider;

/** Reads the config of the picker being rendered. @internal */
export const useDatePickerConfig: ComponentConfigTools<DatePickerConfig, 'closeOnSelect'>['useConfig'] = useConfig;
