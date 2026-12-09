import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { BreadcrumbLabels } from '@cocokits/machines/breadcrumb';

/**
 * The configuration of every Breadcrumb below the provider. Give it with `provideCckBreadcrumbConfig()`,
 * `CCK_BREADCRUMB_CONFIG` or the `breadcrumb` key of `provideCckConfig()`. A `labels` input on a Breadcrumb wins over
 * it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckBreadcrumbConfig {
  /**
   * The texts of the Breadcrumb. Set only the ones you change; the others keep the built-in text.
   * @defaultValue { root: 'Breadcrumb' }
   */
  readonly labels?: Partial<BreadcrumbLabels> | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Breadcrumb, app-wide. */
    breadcrumb?: CckBreadcrumbConfig | undefined;
  }
}

/**
 * The configuration of every Breadcrumb below the provider. A raw `useValue` is the whole config of this level; use `provideCckBreadcrumbConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_BREADCRUMB_CONFIG, useValue: { labels: { root: 'Brotkrumen' } } }]
 */
export const CCK_BREADCRUMB_CONFIG: InjectionToken<CckBreadcrumbConfig | Signal<CckBreadcrumbConfig>> =
  new InjectionToken<CckBreadcrumbConfig | Signal<CckBreadcrumbConfig>>('CCK_BREADCRUMB_CONFIG');

/**
 * Gives the configuration to every Breadcrumb below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckBreadcrumbConfig({ labels: { root: 'Brotkrumen' } })]
 */
export function provideCckBreadcrumbConfig(config: CckBreadcrumbConfig | Signal<CckBreadcrumbConfig>): Provider {
  return provideComponentConfig(CCK_BREADCRUMB_CONFIG, config);
}
