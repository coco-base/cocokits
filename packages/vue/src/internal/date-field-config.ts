import { createComponentConfig } from '@cocokits/vue-core';
import type { DateFieldConfig } from '@cocokits/machines/date-field';

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of every Date field, as the app-wide `dateField` key. */
    readonly dateField?: DateFieldConfig | undefined;
  }
}

/** The built-in config of a Date field: its texts come from the locale and the machine. */
const DEFAULTS: DateFieldConfig = {};

const dateField = createComponentConfig('dateField', DEFAULTS);

/**
 * Sets the defaults of every Date field below the calling component: `labels`, merged one text at a time. It merges
 * over an outer call: the nearest value of each key wins. A prop of the field wins over it, and it wins over the
 * app-wide `dateField` key. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted fields).
 * @example
 * provideDateFieldConfig({ labels: { yearPlaceholder: 'jjjj' } });
 */
export const provideDateFieldConfig = dateField.provideConfig;

/**
 * Resolves the config of one Date field: its own values, the providers, the app-wide `dateField` key, the defaults.
 *
 * @internal
 */
export const useDateFieldConfig = dateField.useConfig;
