import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import { PAGINATOR_DEFAULT_LABELS, type PaginatorLabels } from '@cocokits/machines/paginator';

/**
 * The configuration of every Paginator below the provider. Give it with `provideCckPaginatorConfig()`,
 * `CCK_PAGINATOR_CONFIG` or the `paginator` key of `provideCckConfig()`. An input on a paginator wins over it, then
 * the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckPaginatorConfig {
  /**
   * The page size when the paginator has no `pageSize`. When not set, the first of `pageSizeOptions`, else 50.
   * @defaultValue 50
   */
  readonly pageSize?: number | undefined;
  /**
   * The sizes the page-size Select offers. With fewer than two sizes (the current size counts), the size is plain text.
   * @defaultValue []
   */
  readonly pageSizeOptions?: readonly number[] | undefined;
  /**
   * Sizes the window of page items: it holds `2 * siblingCount + 1` pages, centered on the current page on the first draw. It moves only when the current page leaves it. `siblingCount` is a whole number, 0 or more; with `0` the window holds one page.
   * @defaultValue 2
   */
  readonly siblingCount?: number | undefined;
  /**
   * Whether the first and the last page are always shown, with an ellipsis where pages are skipped.
   * @defaultValue false
   */
  readonly showEdges?: boolean | undefined;
  /**
   * The texts. Give a few keys; the others keep their defaults. The `page` and `range` texts are functions that get the
   * numbers and `format`, which writes a number in the locale of the app.
   */
  readonly labels?: Partial<PaginatorLabels> | undefined;
  /**
   * Whether the page-size label and Select are left out.
   * @defaultValue false
   */
  readonly hidePageSize?: boolean | undefined;
  /**
   * Whether the range label is left out.
   * @defaultValue false
   */
  readonly hideRangeLabel?: boolean | undefined;
  /**
   * Whether the first-page and last-page buttons are drawn.
   * @defaultValue false
   */
  readonly showFirstLastButtons?: boolean | undefined;
  /**
   * Whether the numbered page items are drawn.
   * @defaultValue false
   */
  readonly showPageLinks?: boolean | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Paginator, app-wide. */
    paginator?: CckPaginatorConfig | undefined;
  }
}

/**
 * The configuration of every Paginator below the provider. A raw `useValue` is the whole config of this level; use
 * `provideCckPaginatorConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_PAGINATOR_CONFIG, useValue: { pageSizeOptions: [10, 25, 50] } }]
 */
export const CCK_PAGINATOR_CONFIG: InjectionToken<CckPaginatorConfig | Signal<CckPaginatorConfig>> = new InjectionToken<
  CckPaginatorConfig | Signal<CckPaginatorConfig>
>('CCK_PAGINATOR_CONFIG');

/**
 * Gives the configuration to every Paginator below it. It merges key by key over the config of a provider above;
 * `labels` merges key by key too.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckPaginatorConfig({ pageSizeOptions: [10, 25, 50], showEdges: true })]
 */
export function provideCckPaginatorConfig(config: CckPaginatorConfig | Signal<CckPaginatorConfig>): Provider {
  return provideComponentConfig(CCK_PAGINATOR_CONFIG, config);
}

/** The built-in config of a Paginator, the lowest level. @internal */
export const PAGINATOR_DEFAULTS: Required<Omit<CckPaginatorConfig, 'pageSize' | 'labels'>> &
  Pick<CckPaginatorConfig, 'pageSize'> & { readonly labels: PaginatorLabels } = {
  pageSizeOptions: [],
  siblingCount: 2,
  showEdges: false,
  hidePageSize: false,
  hideRangeLabel: false,
  showFirstLastButtons: false,
  showPageLinks: false,
  labels: PAGINATOR_DEFAULT_LABELS,
};
