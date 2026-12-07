import { createComponentConfig } from '@cocokits/vue-core';
import type { TimeFieldConfig } from '@cocokits/machines/time-field';

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of every Time field, as the app-wide `timeField` key. */
    readonly timeField?: TimeFieldConfig | undefined;
  }
}

/** The built-in config of a Time field: the smallest unit is the minute; the hour cycle comes from the locale. */
const DEFAULTS: TimeFieldConfig = { granularity: 'minute' };

const timeField = createComponentConfig('timeField', DEFAULTS);

/**
 * Sets the defaults of every Time field below the calling component: `hourCycle`, `granularity` and `labels` (merged
 * one text at a time). It merges over an outer call: the nearest value of each key wins. A prop of the field wins
 * over it, and it wins over the app-wide `timeField` key. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted fields).
 * @example
 * provideTimeFieldConfig({ hourCycle: 24, granularity: 'second' });
 */
export const provideTimeFieldConfig = timeField.provideConfig;

/**
 * Resolves the config of one Time field: its own values, the providers, the app-wide `timeField` key, the defaults.
 *
 * @internal
 */
export const useTimeFieldConfig = timeField.useConfig;
