import { createComponentConfig } from '@cocokits/vue-core';

/**
 * The defaults of every ToggleGroup below the provider. A prop of the `ToggleGroup` wins over it, and it wins over
 * the app-wide `toggleGroup` key. `loop` is a prop only.
 */
export interface ToggleGroupConfig {
  /**
   * Whether a press cannot leave the group with nothing pressed. A prop of the group wins.
   *
   * @defaultValue false
   */
  readonly disallowEmpty?: boolean | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the ToggleGroup. */
    readonly toggleGroup?: ToggleGroupConfig | undefined;
  }
}

const DEFAULTS: ToggleGroupConfig = { disallowEmpty: false };

const toggleGroup = createComponentConfig('toggleGroup', DEFAULTS);

/**
 * Sets the defaults of every ToggleGroup below the calling component. It merges over an outer call: the nearest
 * value of each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted groups).
 * @example
 * provideToggleGroupConfig({ disallowEmpty: true });
 */
export const provideToggleGroupConfig = toggleGroup.provideConfig;

/**
 * Resolves the config of one ToggleGroup: its own values, the providers, the app-wide `toggleGroup` key, the defaults.
 *
 * @internal
 */
export const useToggleGroupConfig = toggleGroup.useConfig;
