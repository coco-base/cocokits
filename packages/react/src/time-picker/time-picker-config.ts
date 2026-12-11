'use client';

import type { TimePickerConfig } from '@cocokits/machines/time-picker';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Time picker, as the app-wide `timePicker` key. */
    readonly timePicker?: TimePickerConfig | undefined;
  }
}

/** The built-in config of a Time picker: the machine owns the defaults of the interval and the texts. */
const TIME_PICKER_DEFAULTS = {} satisfies TimePickerConfig;

const { ConfigProvider, useConfig } = createComponentConfig('timePicker', TIME_PICKER_DEFAULTS);

/**
 * Gives the `TimePickerConfig` keys, as props, to every Time picker inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a
 * time. The props of the Time picker win over it, and it wins over the app-wide `timePicker` key of
 * `ConfigProvider`. The hour cycle, the granularity and the texts of the segments come from the `timeField` config.
 *
 * @example
 * <TimePickerConfigProvider interval="15m" labels={{ trigger: 'Zeit wählen' }}>
 *   <TimePicker.Root aria-label="Start" />
 * </TimePickerConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const TimePickerConfigProvider: ComponentConfigProvider<TimePickerConfig> = ConfigProvider;

/** Reads the config of the Time picker being rendered. @internal */
export const useTimePickerConfig: ComponentConfigTools<TimePickerConfig, never>['useConfig'] = useConfig;
