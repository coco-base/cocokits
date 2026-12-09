'use client';

import type { TimeFieldConfig } from '@cocokits/machines/time-field';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Time field, as the app-wide `timeField` key. */
    readonly timeField?: TimeFieldConfig | undefined;
  }
}

/** The built-in config of a Time field: the smallest unit is the minute; the hour cycle comes from the locale. */
const TIME_FIELD_DEFAULTS = { granularity: 'minute' } satisfies TimeFieldConfig;

const { ConfigProvider, useConfig } = createComponentConfig('timeField', TIME_FIELD_DEFAULTS);

/**
 * Gives the `TimeFieldConfig` keys, as props, to every Time field inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a
 * time. The props of the Time field win over it, and it wins over the app-wide `timeField` key of `ConfigProvider`.
 *
 * @example
 * <TimeFieldConfigProvider hourCycle={12} granularity="second">
 *   <TimeField.Root aria-label="Start" />
 * </TimeFieldConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const TimeFieldConfigProvider: ComponentConfigProvider<TimeFieldConfig> = ConfigProvider;

/** Reads the config of the Time field being rendered. @internal */
export const useTimeFieldConfig: ComponentConfigTools<TimeFieldConfig, 'granularity'>['useConfig'] = useConfig;
