import type { BreadcrumbLabels } from '@cocokits/machines/breadcrumb';

/**
 * The config of the Breadcrumb: the texts that every Breadcrumb below a provider takes when it does not set them.
 * `labels` is a prop of `Breadcrumb.Root` and means the same there.
 */
export interface BreadcrumbConfig {
  /**
   * The built-in texts. Set only the ones you change; the others keep their defaults. When not set, every text keeps
   * its default.
   *
   * @remarks `root` is the name of the landmark when the Root has no `aria-label` or `aria-labelledby`.
   *
   * @example
   * <BreadcrumbConfigProvider labels={{ root: 'Brotkrumen' }}>...</BreadcrumbConfigProvider>
   */
  readonly labels?: Partial<BreadcrumbLabels> | undefined;
}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Breadcrumb, as the app-wide `breadcrumb` key. */
    readonly breadcrumb?: BreadcrumbConfig | undefined;
  }
}
