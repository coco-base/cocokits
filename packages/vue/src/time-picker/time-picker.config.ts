import type { TimePickerConfig } from '@cocokits/machines/time-picker';
import { createComponentConfig } from '@cocokits/vue-core';

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The config of every Time picker, as the app-wide `timePicker` key. */
    readonly timePicker?: TimePickerConfig | undefined;
  }
}

/** The built-in config of a Time picker: the machine owns the defaults of the interval and the texts. */
const DEFAULTS: TimePickerConfig = {};

const timePicker = createComponentConfig('timePicker', DEFAULTS);

/**
 * Sets the defaults of every Time picker below the calling component: `interval`, `labels` (merged one text at a
 * time) and `optionConfig`. It merges over an outer call: the nearest value of each key wins. A prop of the Time
 * picker wins over it, and it wins over the app-wide `timePicker` key. The hour cycle, the granularity and the texts
 * of the segments come from the `timeField` config. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted pickers).
 * @example
 * provideTimePickerConfig({ interval: '15m', labels: { trigger: 'Zeit wählen' } });
 */
export const provideTimePickerConfig = timePicker.provideConfig;

/**
 * Resolves the config of one Time picker: its own values, the providers, the app-wide `timePicker` key, the defaults.
 *
 * @internal
 */
export const useTimePickerConfig = timePicker.useConfig;
