import { createComponentConfig } from '@cocokits/vue-core';

/**
 * The defaults of every Progress below the provider. A prop of the `ProgressRoot` wins over it, and it wins over the
 * app-wide `progress` key.
 */
export interface ProgressConfig {
  /**
   * How the value text is written, as `Intl.NumberFormat` options. With `style: 'percent'` it formats the fraction
   * of the range; any other style formats the value.
   *
   * @defaultValue undefined
   */
  readonly format?: Intl.NumberFormatOptions | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Progress. */
    readonly progress?: ProgressConfig | undefined;
  }
}

/** The built-in config of a Progress: no format, so the value text is a whole percent. */
const DEFAULTS: ProgressConfig = {};

const progress = createComponentConfig('progress', DEFAULTS);

/**
 * Sets the defaults of every Progress below the calling component. It merges over an outer call: the nearest value
 * of each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Progress).
 * @example
 * provideProgressConfig({ format: { style: 'percent', maximumFractionDigits: 1 } });
 */
export const provideProgressConfig = progress.provideConfig;

/**
 * Resolves the config of one Progress: its own values, the providers, the app-wide `progress` key, the defaults.
 *
 * @internal
 */
export const useProgressConfig = progress.useConfig;
