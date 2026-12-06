import { createComponentConfig } from '@cocokits/vue-core';

/**
 * The defaults of every Select below the provider. A value on a `SelectRoot` wins over it, and it wins over the
 * app-wide `select` key.
 */
export interface SelectConfig {
  /**
   * How long a pause, in milliseconds, empties the type-to-find text.
   *
   * @defaultValue 500
   */
  readonly typeaheadDebounceInterval?: number | undefined;
  /**
   * Whether an option with the value `null` or `undefined` is chosen like any other option. When not set, such an
   * option clears a single Select.
   *
   * @defaultValue false
   */
  readonly canSelectNullableOptions?: boolean | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Select. */
    readonly select?: SelectConfig | undefined;
  }
}

const DEFAULTS: SelectConfig = { typeaheadDebounceInterval: 500, canSelectNullableOptions: false };

const select = createComponentConfig('select', DEFAULTS);

/**
 * Sets the defaults of every Select below the calling component. It merges over an outer call: the nearest value of
 * each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Selects).
 * @example
 * provideSelectConfig({ canSelectNullableOptions: true });
 */
export const provideSelectConfig = select.provideConfig;

/**
 * Resolves the config of one Select: its own values, the providers, the app-wide `select` key, the defaults.
 *
 * @internal
 */
export const useSelectConfig = select.useConfig;
