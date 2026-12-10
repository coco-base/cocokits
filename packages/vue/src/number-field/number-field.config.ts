import { createComponentConfig } from '@cocokits/vue-core';
import { numberFieldLabels, type NumberFieldConfig } from '@cocokits/machines/number-field';

export type { NumberFieldConfig };

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Number field: the names of the two buttons. */
    readonly numberField?: NumberFieldConfig | undefined;
  }
}

const numberField = createComponentConfig('numberField', { labels: numberFieldLabels });

/**
 * Sets the defaults of every Number field below the calling component. It merges over an outer call: the nearest value
 * of each key wins, and `labels` merge one text at a time. A `labels` prop of the `NumberFieldRoot` wins over it, and
 * it wins over the app-wide `numberField` key. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted fields).
 * @example
 * provideNumberFieldConfig({ labels: { increment: 'Mehr', decrement: 'Weniger' } });
 */
export const provideNumberFieldConfig = numberField.provideConfig;

/**
 * Resolves the config of one Number field: its own values, the providers, the app-wide `numberField` key, the
 * defaults.
 *
 * @internal
 */
export const useNumberFieldConfig = numberField.useConfig;
