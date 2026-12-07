import { createComponentConfig } from '@cocokits/vue-core';
import { BREADCRUMB_LABELS, type BreadcrumbLabels } from '@cocokits/machines/breadcrumb';

/**
 * The defaults of every Breadcrumb below the provider. The `labels` prop of the `BreadcrumbRoot` wins over it, and it
 * wins over the app-wide `breadcrumb` key.
 */
export interface BreadcrumbConfig {
  /**
   * The built-in texts. Set only the ones you change; the others keep their defaults. `root` is the name of the
   * landmark when the root has no `aria-label` or `aria-labelledby`.
   *
   * @defaultValue { root: 'Breadcrumb' }
   * @example
   * provideBreadcrumbConfig({ labels: { root: 'Brotkrumen' } });
   */
  readonly labels?: Partial<BreadcrumbLabels> | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Breadcrumb. */
    readonly breadcrumb?: BreadcrumbConfig | undefined;
  }
}

const breadcrumb = createComponentConfig('breadcrumb', { labels: BREADCRUMB_LABELS });

/**
 * Sets the defaults of every Breadcrumb below the calling component. It merges over an outer call: the nearest value
 * of each key wins, and `labels` merge one text at a time. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Breadcrumbs).
 * @example
 * provideBreadcrumbConfig({ labels: { root: 'Brotkrumen' } });
 */
export const provideBreadcrumbConfig = breadcrumb.provideConfig;

/**
 * Resolves the config of one Breadcrumb: its own values, the providers, the app-wide `breadcrumb` key, the defaults.
 *
 * @internal
 */
export const useBreadcrumbConfig = breadcrumb.useConfig;
