import { createComponentConfig } from '@cocokits/vue-core';
import type { TabsActivationMode } from '@cocokits/machines/tabs';

/**
 * The defaults of every Tabs below the provider. A prop of the `TabsRoot` wins over it, and it wins over the
 * app-wide `tabs` key.
 */
export interface TabsConfig {
  /**
   * When a tab that gets the focus from an arrow key is selected.
   *
   * @defaultValue 'automatic'
   */
  readonly activationMode?: TabsActivationMode | undefined;
  /**
   * Whether a panel that is not selected removes its content. With `false`, the panel keeps it rendered and hidden.
   *
   * @defaultValue true
   */
  readonly unmountOnHide?: boolean | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Tabs. */
    readonly tabs?: TabsConfig | undefined;
  }
}

const DEFAULTS: TabsConfig = { activationMode: 'automatic', unmountOnHide: true };

const tabs = createComponentConfig('tabs', DEFAULTS);

/**
 * Sets the defaults of every Tabs below the calling component. It merges over an outer call: the nearest value of
 * each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Tabs).
 * @example
 * provideTabsConfig({ unmountOnHide: false });
 */
export const provideTabsConfig = tabs.provideConfig;

/**
 * Resolves the config of one Tabs: its own values, the providers, the app-wide `tabs` key, the defaults.
 *
 * @internal
 */
export const useTabsConfig = tabs.useConfig;
