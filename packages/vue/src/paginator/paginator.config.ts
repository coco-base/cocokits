import type { ComputedRef, MaybeRefOrGetter } from 'vue';
import { createComponentConfig } from '@cocokits/vue-core';
import type { PaginatorRootProps } from './paginator.types';

/**
 * The defaults of every Paginator below the provider. A value on a `PaginatorRoot` wins over it, and it wins over the
 * app-wide `paginator` key. `labels` merges one text at a time; any other key is replaced as a whole.
 */
export type PaginatorConfig = Pick<
  PaginatorRootProps,
  'pageSize' | 'pageSizeOptions' | 'siblingCount' | 'showEdges' | 'labels'
>;

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Paginator. */
    readonly paginator?: PaginatorConfig | undefined;
  }
}

/** The keys the built-in config always sets. */
type DefaultedKey = 'pageSizeOptions' | 'siblingCount' | 'showEdges';

/** The resolved config of one Paginator: the keys of {@link DefaultedKey} are always set. */
type ResolvedPaginatorConfig = PaginatorConfig & { readonly [K in DefaultedKey]-?: NonNullable<PaginatorConfig[K]> };

/** The built-in config; `pageSize` has no default here (it falls back to the first option, else 50). */
const DEFAULTS: ResolvedPaginatorConfig = { pageSizeOptions: [], siblingCount: 2, showEdges: false };

const paginator = createComponentConfig('paginator', DEFAULTS);

/**
 * Sets the defaults of every Paginator below the calling component. It merges over an outer call: the nearest value
 * of each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Paginators).
 * @example
 * providePaginatorConfig({ pageSizeOptions: [10, 25, 50], showEdges: true });
 */
export const providePaginatorConfig = paginator.provideConfig;

/**
 * Resolves the config of one Paginator: its own values, the providers, the app-wide `paginator` key, the defaults.
 *
 * @internal
 */
export const usePaginatorConfig = paginator.useConfig as (
  instanceValues?: MaybeRefOrGetter<Partial<PaginatorConfig> | undefined>,
) => ComputedRef<ResolvedPaginatorConfig>;
