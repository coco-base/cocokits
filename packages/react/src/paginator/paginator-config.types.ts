import type { PaginatorRootProps } from './paginator.types';

/**
 * The config of the Paginator: the defaults that every Paginator below a provider takes for the props it does not set.
 * The keys are props of `Paginator.Root` and mean the same there. `labels` merges one text at a time.
 */
export type PaginatorConfig = Pick<
  PaginatorRootProps,
  'pageSize' | 'pageSizeOptions' | 'siblingCount' | 'showEdges' | 'labels'
>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Paginator, as the app-wide `paginator` key. */
    readonly paginator?: PaginatorConfig | undefined;
  }
}
