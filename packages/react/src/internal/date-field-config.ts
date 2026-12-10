'use client';

import type { DateFieldConfig } from '@cocokits/machines/date-field';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Date field, as the app-wide `dateField` key. */
    readonly dateField?: DateFieldConfig | undefined;
  }
}

/** The built-in config of a Date field: its texts come from the locale and the machine. */
const DATE_FIELD_DEFAULTS = {} satisfies DateFieldConfig;

const { ConfigProvider, useConfig } = createComponentConfig('dateField', DATE_FIELD_DEFAULTS);

/**
 * Gives the `DateFieldConfig` keys, as props, to every Date field inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a
 * time. The props of the Date field win over it, and it wins over the app-wide `dateField` key of `ConfigProvider`.
 *
 * @example
 * <DateFieldConfigProvider labels={{ yearPlaceholder: 'jjjj' }}>
 *   <DateField.Root aria-label="Birthday" />
 * </DateFieldConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const DateFieldConfigProvider: ComponentConfigProvider<DateFieldConfig> = ConfigProvider;

/** Reads the config of the Date field being rendered. @internal */
export const useDateFieldConfig: ComponentConfigTools<DateFieldConfig, never>['useConfig'] = useConfig;
