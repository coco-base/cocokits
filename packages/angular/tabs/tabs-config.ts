import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';

/**
 * The configuration of every Tabs below the provider. Give it with `provideCckTabsConfig()`, `CCK_TABS_CONFIG` or the
 * `tabs` key of `provideCckConfig()`. An input on a Tabs wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckTabsConfig {
  /**
   * Whether every panel keeps its content rendered from the start. A `cckTabContent` template is kept after its first visit.
   * @defaultValue false
   */
  readonly preserveContent?: boolean | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Tabs, app-wide. */
    tabs?: CckTabsConfig | undefined;
  }
}

/**
 * The configuration of every Tabs below the provider. A raw `useValue` is the whole config of this level; use `provideCckTabsConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TABS_CONFIG, useValue: { preserveContent: true } }]
 */
export const CCK_TABS_CONFIG: InjectionToken<CckTabsConfig | Signal<CckTabsConfig>> = new InjectionToken<
  CckTabsConfig | Signal<CckTabsConfig>
>('CCK_TABS_CONFIG');

/**
 * Gives the configuration to every Tabs below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckTabsConfig({ preserveContent: true })]
 */
export function provideCckTabsConfig(config: CckTabsConfig | Signal<CckTabsConfig>): Provider {
  return provideComponentConfig(CCK_TABS_CONFIG, config);
}
